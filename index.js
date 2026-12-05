/**
 * Host half of the interface refresh bundle.
 *
 * The browser owns the visual changes. This half owns the one operation the
 * browser cannot perform: deleting a stored session. A live session is first
 * archived (the registry stops its running work), marked for collection, and
 * purged when its agent is disposed or on the next launch. A cold session is
 * removed immediately.
 */
import { readFile, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'

/** Host services used by the session-delete operation. */
export const inject = ['connection', 'sessionPersistence', 'sessions', 'workspaceRegistry']

/** Delete only ids the session store could have produced; never a path fragment. */
const SESSION_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,180}$/

/** Minimal delay before a disposed session's file handle is expected to be closed. */
const DISPOSE_SETTLE_MS = 250

/**
 * Register the authenticated browser RPC channel and the pending-deletion
 * collector.
 * @param {import('@deepseek-ai/cordis').Context} ctx - Host plugin context.
 */
export function apply(ctx) {
  const tombstones = new Set()
  const tombstonePath = join(process.env.DSH_HOME ?? join(homedir(), '.dsh'), '.dsh-ui-refresh-deletions.json')
  const purgeTimers = new Map()

  /** Read the durable pending-deletion set. */
  const loadTombstones = async () => {
    if (tombstonePath === undefined) return []
    try {
      const parsed = JSON.parse(await readFile(tombstonePath, 'utf8'))
      return Array.isArray(parsed) ? parsed.filter(id => typeof id === 'string' && SESSION_ID.test(id)) : []
    } catch (error) {
      if (error?.code !== 'ENOENT') ctx.logger.warn(`ui-refresh: could not read pending deletions: ${String(error)}`)
      return []
    }
  }

  /** Persist the pending-deletion set; callers tolerate a failed marker write. */
  const saveTombstones = async () => {
    if (tombstonePath === undefined) return
    try {
      await writeFile(tombstonePath, JSON.stringify([...tombstones]), 'utf8')
    } catch (error) {
      ctx.logger.warn(`ui-refresh: could not save pending deletions: ${String(error)}`)
    }
  }

  /** Remember a live session so its files are removed after disposal. */
  const remember = async (sessionId) => {
    tombstones.add(sessionId)
    await saveTombstones()
  }

  /** Stop tracking a session without touching its files. */
  const forget = async (sessionId) => {
    tombstones.delete(sessionId)
    const timer = purgeTimers.get(sessionId)
    if (timer !== undefined) {
      clearTimeout(timer)
      purgeTimers.delete(sessionId)
    }
    await saveTombstones()
  }

  /** Delete the session-owned directory, refusing any path that is not exactly that id's directory. */
  const removeStoredSession = async (sessionId) => {
    const snapshot = await ctx.sessionPersistence.stat(sessionId)
    const location = snapshot?.location?.path
    if (location === undefined) return false
    const directory = dirname(location)
    if (basename(directory) !== sessionId) {
      throw new Error(`refusing to delete unexpected session path ${JSON.stringify(directory)} for ${sessionId}`)
    }
    await rm(directory, { recursive: true, force: true })
    return true
  }

  /** Remove a cold session and tell every connected browser that its row is gone. */
  const purge = async (sessionId) => {
    if (ctx.sessions.get(sessionId) !== undefined) return false
    const removed = await removeStoredSession(sessionId)
    if (removed) {
      ctx.emit('api-session/removed', sessionId)
      // A deleted session must not keep pinned/archived registry membership.
      void Promise.resolve(ctx.workspaceRegistry.unarchiveSession(sessionId)).catch(() => {})
    }
    await forget(sessionId)
    return true
  }

  /** Retry a purge for a short while after disposal: Windows may still hold the log handle. */
  const purgeSoon = (sessionId) => {
    if (purgeTimers.has(sessionId)) return
    const started = Date.now()
    const attempt = async () => {
      try {
        if (await purge(sessionId)) return
      } catch (error) {
        ctx.logger.warn(`ui-refresh: session ${sessionId} purge failed: ${String(error)}`)
      }
      if (Date.now() - started > 20_000) {
        purgeTimers.delete(sessionId)
        return
      }
      const timer = setTimeout(() => { void attempt() }, 750)
      purgeTimers.set(sessionId, timer)
    }
    const timer = setTimeout(() => { void attempt() }, DISPOSE_SETTLE_MS)
    purgeTimers.set(sessionId, timer)
  }

  /** Delete or archive one session for the browser. */
  const deleteSession = async (sessionId) => {
    if (!SESSION_ID.test(sessionId)) {
      return { ok: false, error: { code: 'ui-refresh/invalid-session', message: 'Invalid session id', details: {} } }
    }
    if (ctx.sessions.get(sessionId) !== undefined) {
      // Live sessions cannot be unlinked safely while their writer owns the file.
      // Archive through the registry (stopping owned work) so the row disappears
      // now; the collector removes storage once the agent is disposed.
      await ctx.workspaceRegistry.archiveSession(sessionId, { stopActivity: true })
      await remember(sessionId)
      purgeSoon(sessionId)
      return { ok: true, value: { action: 'archived' } }
    }
    try {
      const snapshot = await ctx.sessionPersistence.stat(sessionId)
      if (snapshot?.location !== undefined) {
        await removeStoredSession(sessionId)
      }
      ctx.emit('api-session/removed', sessionId)
      await forget(sessionId)
      return { ok: true, value: { action: 'deleted' } }
    } catch (error) {
      return {
        ok: false,
        error: { code: 'ui-refresh/delete-failed', message: error instanceof Error ? error.message : String(error), details: {} },
      }
    }
  }

  // Purge sessions marked in a previous run before the next launch shows them again.
  ctx.effect(() => {
    const timer = setTimeout(() => {
      void (async () => {
        for (const sessionId of await loadTombstones()) {
          tombstones.add(sessionId)
          if (ctx.sessions.get(sessionId) === undefined) purgeSoon(sessionId)
        }
      })()
    }, 1_500)
    return () => { clearTimeout(timer) }
  }, 'ui-refresh: resume pending deletions')

  // A disposed agent releases the log writer: the deferred purge can run now.
  ctx.on('session/disposed', (session) => {
    if (tombstones.has(session.id)) purgeSoon(session.id)
  })

  // Restoring an archived session cancels its pending deletion before the purge.
  ctx.on('workspace/session-unarchiving', ({ sessionId }) => {
    if (tombstones.has(sessionId)) void forget(sessionId)
  })

  ctx.effect(() => {
    const dispose = ctx.connection.fetch.register({
      path: '/api/ui-refresh/session-delete',
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        let payload
        try {
          payload = await request.json()
        } catch {
          return Response.json(
            { ok: false, error: { code: 'ui-refresh/invalid-body', message: 'Expected a JSON body', details: {} } },
            { status: 400 },
          )
        }
        const sessionId = typeof payload === 'object' && payload !== null && typeof payload.sessionId === 'string'
          ? payload.sessionId
          : ''
        return Response.json(await deleteSession(sessionId))
      },
    })
    return () => { void dispose() }
  }, 'ui-refresh: session delete route')
}
