/**
 * Browser half of the interface refresh bundle.
 *
 * Keeps the host's components and replaces only the surrounding chrome:
 * the app content card, the workspace toolbar, the sidebar footer navigation,
 * and a delete action on every session row.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-ui-refresh',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useMemo, useRef, useState, useSyncExternalStore } = React

    const NS = 'uiRefresh'

    const zh = {
      delete: '删除会话',
      deleteTitle: '删除会话？',
      deleteDesc: '“{title}”将从列表和本地记录中删除，无法恢复。',
      cancel: '取消',
      confirm: '删除',
      deleting: '正在删除…',
      failed: '删除失败：{message}',
      plugins: '插件',
      schedules: '自动化任务',
      workbench: '工作台',
      enterAi: '进入AI',
      more: '更多',
      navLabel: '侧栏导航',
      untitled: '未命名会话',
      deleteTip: '删除会话',
    }

    const en = {
      delete: 'Delete session',
      deleteTitle: 'Delete session?',
      deleteDesc: '“{title}” will be removed from the list and local storage. This cannot be undone.',
      cancel: 'Cancel',
      confirm: 'Delete',
      deleting: 'Deleting…',
      failed: 'Could not delete: {message}',
      plugins: 'Plugins',
      schedules: 'Automations',
      workbench: 'Workbench',
      enterAi: 'Enter AI',
      more: 'More',
      navLabel: 'Sidebar navigation',
      untitled: 'Untitled session',
      deleteTip: 'Delete session',
    }

    const CSS = String.raw`
      /* The central application panel becomes a bordered, rounded card. */
      div:has(> [data-slot="main"]) {
        margin: 4px !important;
        min-height: 0 !important;
        border: 1px solid var(--dsw-alias-border-l2) !important;
        border-radius: 14px !important;
        overflow: hidden !important;
        background: var(--dsw-alias-bg-base);
        box-shadow: none;
      }

      /* Remove the wordmark; keep the panel toggle as the only brand-row control. */
      [data-slot="sidebar"] [data-slot="sidebar.brand.mark"],
      [data-slot="sidebar"] [data-slot="sidebar.brand.name"] { display: none !important; }
      [data-slot="sidebar"] button:has([data-slot="sidebar.brand.mark"]) { display: none !important; }
      html[data-windows-titlebar] [data-slot="sidebar"] > div { padding-top: 0 !important; }
      html[data-windows-titlebar] [data-slot="sidebar"] > div > div:first-child {
        height: 0 !important;
        min-height: 0 !important;
        padding: 0 !important;
        margin: 0 !important;
        overflow: visible !important;
      }

      /* The collapsed rail shows the panel toggle rather than the whale mark. */
      [data-slot="sidebar"] [data-sidebar-toggle] > span[aria-hidden="true"] { display: none !important; }
      [data-slot="sidebar"] [data-sidebar-toggle] > svg { display: block !important; }

      /* The panel shortcuts live in the Windows caption bar; the footer copy is web-only. */
      [data-slot="sidebar"] nav[aria-label] { display: none !important; }
      html[data-dsh-titlebar-nav] [data-dsr-foot] { display: none !important; }

      /* Session views replace the conversation title row. */
      header:has([data-conversation-tabs]) {
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
        min-height: 48px !important;
        padding: 0 20px !important;
      }
      header:has([data-conversation-tabs]) [class*="titleCluster"],
      header:has([data-conversation-tabs]) [class*="headerUtilities"] {
        display: none !important;
      }
      header:has([data-conversation-tabs]) [class*="titleRow"] {
        display: flex !important;
        flex: 0 0 28px !important;
        order: 2;
        width: 28px !important;
        min-width: 0 !important;
        margin-left: auto !important;
      }
      header:has([data-conversation-tabs]) [class*="tabs"] {
        order: 1;
        flex: 1;
        min-width: 0;
        align-items: center !important;
        flex-wrap: nowrap !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      header:has([data-conversation-tabs]) [data-conversation-header-corner] {
        margin-right: 0 !important;
      }
      [data-conversation-tabs] {
        min-height: 0 !important;
        align-items: center !important;
        flex-wrap: nowrap !important;
        gap: 28px !important;
      }
      [data-conversation-tabs] ~ * { display: none !important; }

      /* Account identity moves from the foot into the Windows caption bar. */
      html[data-windows-titlebar] [data-slot="sidebar.settings"] > div:first-child {
        position: fixed;
        top: 6px;
        right: 146px;
        left: auto;
        width: max-content !important;
        max-width: 210px;
        height: 28px;
        box-sizing: border-box;
        z-index: 1200;
        margin: 0 !important;
        padding: 0;
        -webkit-app-region: no-drag;
      }
      html[data-windows-titlebar] [data-slot="sidebar.settings"] > div:first-child > * {
        min-width: 0;
      }
      html[data-windows-titlebar] [data-slot="sidebar.settings"] > div:first-child button[aria-haspopup="menu"] {
        width: auto !important;
        max-width: 200px;
        height: 28px !important;
        padding: 2px 8px !important;
        gap: 6px !important;
        border-radius: 6px !important;
        font-size: 13px !important;
        -webkit-app-region: no-drag;
      }

      /* Workspace toolbar: no title, and search/filter/add aligned to the left. */
      [data-sidebar-workspace-header] {
        justify-content: flex-start !important;
        gap: 2px !important;
        padding-left: 8px !important;
      }
      [data-sidebar-workspace-header] > span:first-child { display: none !important; }
      [data-sidebar-workspace-header] > div:has(input) {
        flex: 0 0 28px !important;
        max-width: 28px !important;
        margin-left: 0 !important;
      }
      [data-sidebar-workspace-header]:has(button[aria-expanded="true"]) > div:has(input) {
        flex: 1 1 auto !important;
        max-width: 100% !important;
      }
      [data-sidebar-workspace-header] > div:not(:has(input)) {
        max-width: none !important;
        margin-left: 0 !important;
      }

      [data-dsr-foot] {
        display: flex;
        flex-direction: column;
        gap: 2px;
        width: 100%;
        box-sizing: border-box;
        padding: 6px 0 8px;
        margin-top: 4px;
        border-top: 1px solid var(--dsw-alias-border-l3);
      }
      [data-dsr-foot][data-wide="false"] { align-items: center; padding: 6px 0; }
      .dsr-nav-row {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        height: 32px;
        box-sizing: border-box;
        padding: 0 9px;
        border: 0;
        border-radius: 10px;
        background: transparent;
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-size: 14px;
        line-height: 22px;
        text-align: left;
        cursor: pointer;
      }
      .dsr-nav-row:hover,
      .dsr-nav-row[data-active="true"] { background: var(--dsw-alias-interactive-bg-hover); }
      .dsr-nav-row:focus-visible {
        outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
        outline-offset: -2px;
      }
      .dsr-nav-icon {
        flex: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 18px;
        height: 18px;
        color: var(--dsw-alias-label-secondary);
      }
      .dsr-nav-row[data-active="true"] .dsr-nav-icon { color: var(--dsw-alias-label-primary); }
      .dsr-nav-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .dsr-more { position: relative; width: 100%; }
      [data-wide="false"] .dsr-nav-row {
        justify-content: center;
        width: 36px;
        height: 36px;
        padding: 0;
        border-radius: 12px;
      }
      [data-wide="false"] .dsr-nav-label,
      [data-wide="false"] .dsr-chevron { display: none; }
      .dsr-more-menu {
        position: absolute;
        left: 0;
        right: 0;
        bottom: calc(100% + 6px);
        z-index: 20;
        padding: 5px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 12px;
        background: var(--dsw-alias-bg-overlay);
        box-shadow: 0 16px 40px rgb(15 23 42 / 16%);
      }
      [data-wide="false"] .dsr-more-menu { left: 42px; right: auto; bottom: 0; width: 190px; }
      .dsr-menu-item {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        height: 32px;
        padding: 0 8px;
        border: 0;
        border-radius: 8px;
        background: transparent;
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-size: 14px;
        text-align: left;
        cursor: pointer;
      }
      .dsr-menu-item:hover { background: var(--dsw-alias-interactive-bg-hover); }

      .dsr-row-action {
        flex: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        padding: 0;
        border: 0;
        border-radius: var(--dsw-radius-sm);
        background: transparent;
        color: var(--dsw-alias-label-secondary);
        cursor: pointer;
      }
      .dsr-row-action:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }

      .dsr-delete-menu {
        display: flex;
        align-items: center;
        gap: 9px;
        width: 100%;
        min-height: 34px;
        padding: 0 10px;
        border: 0;
        border-radius: 8px;
        background: transparent;
        color: var(--dsw-alias-label-primary);
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .dsr-delete-menu:hover { background: var(--dsw-alias-interactive-bg-hover); }

      .dsr-backdrop {
        position: fixed;
        inset: 0;
        z-index: 120;
        display: grid;
        place-items: center;
        padding: 24px;
        background: rgb(15 23 42 / 30%);
        backdrop-filter: blur(2px);
        pointer-events: auto;
      }
      .dsr-dialog {
        width: min(420px, calc(100vw - 32px));
        box-sizing: border-box;
        padding: 22px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 16px;
        background: var(--dsw-alias-bg-overlay);
        color: var(--dsw-alias-label-primary);
        box-shadow: 0 24px 70px rgb(15 23 42 / 24%);
      }
      .dsr-dialog h2 { margin: 0; font-size: 17px; font-weight: 600; line-height: 26px; }
      .dsr-dialog p { margin: 10px 0 0; color: var(--dsw-alias-label-secondary); font-size: 14px; line-height: 22px; }
      .dsr-dialog-error { margin-top: 12px; color: var(--dsw-alias-state-error-primary, #b42318); font-size: 13px; line-height: 20px; }
      .dsr-dialog-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 20px; }
      .dsr-btn {
        height: 34px;
        padding: 0 14px;
        border: 1px solid var(--dsw-alias-border-l3);
        border-radius: 9px;
        background: var(--dsw-alias-button-elevated-fill);
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-size: 14px;
        cursor: pointer;
      }
      .dsr-btn:hover { background: var(--dsw-alias-button-floating-hover); }
      .dsr-btn[data-danger="true"] {
        border-color: transparent;
        background: var(--dsw-alias-state-error-primary, #b42318);
        color: #fff;
      }
      .dsr-btn:disabled { opacity: .55; cursor: default; }
    `

    const TITLEBAR_CSS = String.raw`
      /* Workbench mode has no chat New Session control; drop it and its space. */
      :host-context(html[data-dsh-workbench]) {
        --dsh-windows-menu-start: 48px !important;
      }
      :host-context(html[data-dsh-workbench]) button[aria-label='新会话'],
      :host-context(html[data-dsh-workbench]) button[aria-label='New session'] {
        display: none !important;
      }
      .dsr-tb-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 28px;
        padding: 0 8px;
        border: 0;
        border-radius: 6px;
        background: transparent;
        color: var(--dsw-alias-label-secondary);
        font: inherit;
        font-size: 13px;
        line-height: 20px;
        cursor: default;
        -webkit-app-region: no-drag;
      }
      .dsr-tb-btn:hover,
      .dsr-tb-btn[aria-expanded="true"],
      .dsr-tb-btn[data-active="true"] {
        background: var(--dsw-alias-interactive-bg-hover);
        color: var(--dsw-alias-label-primary);
      }
      .dsr-tb-btn:focus-visible {
        outline: 2px solid var(--dsw-alias-state-business-primary);
        outline-offset: -2px;
      }
      .dsr-tb-icon {
        flex: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 16px;
        height: 16px;
      }
      .dsr-tb-label { white-space: nowrap; }
      .dsr-tb-menu {
        position: fixed;
        z-index: 1200;
        min-width: 190px;
        padding: 5px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 10px;
        background: var(--dsw-alias-bg-overlay);
        box-shadow: 0 16px 40px rgb(15 23 42 / 16%);
        font-family: var(--dsw-font-family);
        -webkit-app-region: no-drag;
      }
      .dsr-tb-menu[hidden] { display: none; }
      .dsr-tb-menu-item {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        height: 30px;
        padding: 0 8px;
        border: 0;
        border-radius: 7px;
        background: transparent;
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-size: 13px;
        text-align: left;
        cursor: default;
        -webkit-app-region: no-drag;
      }
      .dsr-tb-menu-item:hover { background: var(--dsw-alias-interactive-bg-hover); }
      @media (max-width: 760px) {
        .dsr-tb-label { display: none; }
        .dsr-tb-btn { padding: 0 6px; }
      }
    `

    const ICON_PATHS = {
      plugins: [
        'M12 3l1.6 4.6L18 9.2l-4.4 1.6L12 15.4l-1.6-4.6L6 9.2l4.4-1.6L12 3z',
        'M5 15l.9 2.6L8.5 18.5l-2.6.9L5 22l-.9-2.6L1.5 18.5l2.6-.9L5 15z',
      ],
      schedules: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 7.5V12l3 2'],
      workbench: ['M3 5h18v14H3z', 'M9 5v14', 'M13 9h5', 'M13 13h5'],
      more: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h6v6h-6z'],
    }

    /** Create a small inline icon node for the caption bar. */
    function iconMarkup(name, size = 16) {
      return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(ICON_PATHS[name] ?? ICON_PATHS.more).map(path => `<path d="${path}"></path>`).join('')}</svg>`
    }

    /**
     * Replace the native Windows caption menubar's Application/Edit buttons with
     * the three panel destinations. The preload owns the shadow host; this only
     * edits that open shadow root once the shell exists.
     */
    function installTitlebarMenu(ctx, t) {
      let host
      let shadow
      let bar
      let style
      let menu
      let moreButton
      let workbenchButton
      let originalNodes
      let originalLabel
      let observer
      let offPanels
      let offActive
      let offLocale
      let disposed = false
      let currentButtons = []

      const readPanels = () => ctx.slots.entriesOfSlot('sidebar.panellist')
        .map(({ options }) => ({
          id: options.id,
          order: options.order ?? 0,
          label: panelLabel(ctx, options, t),
        }))
        .sort((left, right) => left.order - right.order)

      const hideMenu = () => {
        if (menu === undefined) return
        menu.hidden = true
        moreButton?.setAttribute('aria-expanded', 'false')
      }

      const updateWorkbenchButton = (active) => {
        if (workbenchButton === undefined) return
        const inside = active === 'workbench'
        const panel = readPanels().find(entry => entry.id === 'workbench')
        const label = inside ? t('enterAi') : (panel?.label ?? t('workbench'))
        workbenchButton.dataset.active = inside ? 'true' : 'false'
        workbenchButton.setAttribute('aria-label', label)
        workbenchButton.title = label
        const text = workbenchButton.querySelector('.dsr-tb-label')
        if (text !== null) text.textContent = label
        if (inside) workbenchButton.setAttribute('aria-current', 'page')
        else workbenchButton.removeAttribute('aria-current')
      }

      const updateActive = () => {
        const active = ctx.layout.panelInfo.getSnapshot().activePanelId
        for (const button of currentButtons) {
          button.dataset.active = button.dataset.panel === active ? 'true' : 'false'
          if (button.dataset.panel === active) button.setAttribute('aria-current', 'page')
          else button.removeAttribute('aria-current')
        }
        updateWorkbenchButton(active)
      }

      const selectPanel = (id) => {
        hideMenu()
        try {
          ctx.layout.selectPanel(id)
        } catch (error) {
          console.warn('ui-refresh: panel navigation failed', error)
        }
      }

      const makeButton = (id, label, icon) => {
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'dsr-tb-btn'
        button.dataset.panel = id
        button.setAttribute('aria-label', label)
        button.title = label
        const glyph = document.createElement('span')
        glyph.className = 'dsr-tb-icon'
        glyph.innerHTML = iconMarkup(icon)
        const text = document.createElement('span')
        text.className = 'dsr-tb-label'
        text.textContent = label
        button.append(glyph, text)
        button.addEventListener('click', () => { selectPanel(id) })
        return button
      }

      /**
       * The caption bar's chat/workbench switch. The label names the destination
       * the click reaches, so it reads 工作台 in the conversation and 进入AI in
       * the workbench.
       */
      const makeWorkbenchButton = () => {
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'dsr-tb-btn'
        button.dataset.panel = 'workbench'
        const glyph = document.createElement('span')
        glyph.className = 'dsr-tb-icon'
        glyph.innerHTML = iconMarkup('workbench')
        const text = document.createElement('span')
        text.className = 'dsr-tb-label'
        button.append(glyph, text)
        button.addEventListener('click', () => {
          hideMenu()
          const active = ctx.layout.panelInfo.getSnapshot().activePanelId
          try {
            ctx.layout.selectPanel(active === 'workbench' ? null : 'workbench')
          } catch (error) {
            console.warn('ui-refresh: workbench navigation failed', error)
          }
        })
        return button
      }

      const renderMenu = () => {
        if (menu === undefined) return
        // The workbench has its own caption-bar switch; keep it out of the menu.
        const entries = readPanels().filter(entry => entry.id !== 'workbench')
        menu.replaceChildren()
        for (const entry of entries) {
          const item = document.createElement('button')
          item.type = 'button'
          item.role = 'menuitem'
          item.className = 'dsr-tb-menu-item'
          const glyph = document.createElement('span')
          glyph.className = 'dsr-tb-icon'
          glyph.innerHTML = iconMarkup(entry.id === 'plugins' ? 'plugins' : entry.id === 'schedules' ? 'schedules' : entry.id === 'workbench' ? 'workbench' : 'more', 14)
          const text = document.createElement('span')
          text.textContent = entry.label
          item.append(glyph, text)
          item.addEventListener('click', () => { selectPanel(entry.id) })
          menu.append(item)
        }
      }

      const showMenu = () => {
        if (menu === undefined || moreButton === undefined) return
        renderMenu()
        const rect = moreButton.getBoundingClientRect()
        menu.style.left = `${Math.round(rect.left)}px`
        menu.style.top = `${Math.round(rect.bottom + 6)}px`
        menu.hidden = false
        moreButton.setAttribute('aria-expanded', 'true')
      }

      const refresh = () => {
        if (bar === undefined) return
        // The caption bar keeps the chat/workbench switch and the More launcher;
        // the menu itself lists every panel except this dedicated switch.
        currentButtons = []
        moreButton = document.createElement('button')
        moreButton.type = 'button'
        moreButton.className = 'dsr-tb-btn'
        moreButton.setAttribute('aria-label', t('more'))
        moreButton.setAttribute('aria-haspopup', 'menu')
        moreButton.setAttribute('aria-expanded', 'false')
        moreButton.title = t('more')
        const moreGlyph = document.createElement('span')
        moreGlyph.className = 'dsr-tb-icon'
        moreGlyph.innerHTML = iconMarkup('more')
        const moreLabel = document.createElement('span')
        moreLabel.className = 'dsr-tb-label'
        moreLabel.textContent = t('more')
        moreButton.append(moreGlyph, moreLabel)
        moreButton.addEventListener('click', () => {
          if (menu !== undefined && !menu.hidden) hideMenu()
          else showMenu()
        })
        workbenchButton = readPanels().some(entry => entry.id === 'workbench') ? makeWorkbenchButton() : undefined
        bar.replaceChildren(...(workbenchButton === undefined ? [] : [workbenchButton]), moreButton)
        bar.setAttribute('aria-label', t('navLabel'))
        updateActive()
        hideMenu()
      }

      const mount = () => {
        if (disposed) return false
        host = document.querySelector('[data-windows-menu]')
        shadow = host?.shadowRoot
        bar = shadow?.querySelector('[role="menubar"]')
        if (shadow === null || shadow === undefined || bar === null || bar === undefined) return false
        // Remove nodes from an earlier plugin generation before taking over.
        for (const stale of shadow.querySelectorAll('[data-dsr-titlebar]')) stale.remove()
        originalNodes = [...bar.childNodes]
        originalLabel = bar.getAttribute('aria-label')
        bar.replaceChildren()
        bar.setAttribute('aria-label', t('navLabel'))
        style = document.createElement('style')
        style.dataset.dsrTitlebar = ''
        style.textContent = TITLEBAR_CSS
        shadow.append(style)
        menu = document.createElement('div')
        menu.className = 'dsr-tb-menu'
        menu.dataset.dsrTitlebar = ''
        menu.hidden = true
        menu.setAttribute('role', 'menu')
        shadow.append(menu)
        document.documentElement.dataset.dshTitlebarNav = ''
        const onPointerDown = (event) => {
          if (menu === undefined || menu.hidden) return
          if (event.composedPath().includes(host)) return
          hideMenu()
        }
        const onKeyDown = (event) => { if (event.key === 'Escape') hideMenu() }
        const onResize = () => { hideMenu() }
        document.addEventListener('pointerdown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown, true)
        window.addEventListener('resize', onResize)
        offPanels = ctx.slots.subscribe('sidebar.panellist', refresh)
        offActive = ctx.layout.panelInfo.subscribe(updateActive)
        offLocale = ctx.locale.subscribe(refresh)
        refresh()
        return () => {
          document.removeEventListener('pointerdown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown, true)
          window.removeEventListener('resize', onResize)
          offPanels?.()
          offActive?.()
          offLocale?.()
          style?.remove()
          menu?.remove()
          bar?.replaceChildren(...(originalNodes ?? []))
          if (originalLabel !== null) bar?.setAttribute('aria-label', originalLabel)
          else bar?.removeAttribute('aria-label')
          delete document.documentElement.dataset.dshTitlebarNav
          moreButton = undefined
          workbenchButton = undefined
          currentButtons = []
        }
      }

      const cleanupMount = mount()
      if (cleanupMount === false) {
        observer = new MutationObserver(() => {
          const cleanup = mount()
          if (cleanup !== false) {
            observer?.disconnect()
            observer = undefined
            // Keep the mounted cleanup reachable through the outer disposer.
            mountedCleanup = cleanup
          }
        })
        observer.observe(document.body, { childList: true, subtree: true })
      }
      let mountedCleanup = cleanupMount || undefined
      return () => {
        disposed = true
        observer?.disconnect()
        observer = undefined
        mountedCleanup?.()
        mountedCleanup = undefined
      }
    }

    /** Small external store for values shared by independent slot entries. */
    function createStore(initial) {
      let value = initial
      const listeners = new Set()
      return {
        get: () => value,
        set(next) {
          if (Object.is(next, value)) return
          value = next
          for (const listener of [...listeners]) listener()
        },
        subscribe(listener) {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
      }
    }

    function useStore(store) {
      return useSyncExternalStore(store.subscribe, store.get, store.get)
    }

    function icon(paths, size) {
      return h('svg', {
        viewBox: '0 0 24 24',
        width: size || 18,
        height: size || 18,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.7,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
      }, ...paths.map((d, index) => h('path', { key: index, d })))
    }

    const icons = {
      plugins: size => icon(['M12 3l1.6 4.6L18 9.2l-4.4 1.6L12 15.4l-1.6-4.6L6 9.2l4.4-1.6L12 3z', 'M5 15l.9 2.6L8.5 18.5l-2.6.9L5 22l-.9-2.6L1.5 18.5l2.6-.9L5 15z'], size),
      schedules: size => icon(['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 7.5V12l3 2'], size),
      more: size => icon(['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h6v6h-6z'], size),
      trash: size => icon(['M4 7h16', 'M9 7V4h6v3', 'M6.5 7l.8 12h9.4l.8-12', 'M10 11v4.5', 'M14 11v4.5'], size),
    }

    function labelFor(id, t) {
      if (id === 'plugins') return t('plugins')
      if (id === 'schedules') return t('schedules')
      return id
    }

    /**
     * Resolve a panel row's registered label the way the host sidebar does.
     * Custom panels register a function (or a localized text); reading only the
     * id made the workbench appear as "workbench" in the menu.
     */
    function panelLabel(ctx, options, t) {
      const raw = options.label
      let value = raw
      if (typeof raw === 'function') {
        try { value = raw() } catch (error) { value = undefined }
      }
      if (typeof value === 'string' && value.trim() !== '') return value.trim()
      if (value !== null && typeof value === 'object') {
        try {
          const resolved = ctx.locale.resolveText(value)
          if (typeof resolved === 'string' && resolved.trim() !== '') return resolved.trim()
        } catch (error) { /* fall through */ }
      }
      return labelFor(options.id, t)
    }

    function DeleteDialog({ t, pending, close, clearPending }) {
      const request = useStore(pending)
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState(undefined)
      const cancelRef = useRef(null)
      const busyRef = useRef(false)

      useEffect(() => { busyRef.current = busy }, [busy])

      useEffect(() => {
        if (request === undefined) return
        setBusy(false)
        setError(undefined)
        const frame = requestAnimationFrame(() => { cancelRef.current?.focus() })
        const onKeyDown = (event) => {
          if (event.key === 'Escape' && !busyRef.current) close()
        }
        document.addEventListener('keydown', onKeyDown)
        return () => {
          cancelAnimationFrame(frame)
          document.removeEventListener('keydown', onKeyDown)
        }
      }, [request, close])

      if (request === undefined) return null
      const title = request.title?.trim() === '' || request.title === undefined ? t('untitled') : request.title
      const submit = () => {
        if (busy) return
        setBusy(true)
        setError(undefined)
        fetch('/api/ui-refresh/session-delete', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ sessionId: request.sessionId }),
        }).then(async (response) => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          return response.json()
        }).then((result) => {
          if (result.ok) {
            clearPending()
            return
          }
          setBusy(false)
          setError(t('failed', { message: result.error.message }))
        }).catch((reason) => {
          setBusy(false)
          setError(t('failed', { message: reason instanceof Error ? reason.message : String(reason) }))
        })
      }

      return h('div', {
        className: 'dsr-backdrop',
        onMouseDown: (event) => { if (event.target === event.currentTarget && !busy) close() },
      }, h('div', {
        className: 'dsr-dialog',
        role: 'alertdialog',
        'aria-modal': 'true',
        'aria-labelledby': 'dsr-delete-title',
        'aria-describedby': 'dsr-delete-desc',
      },
      h('h2', { id: 'dsr-delete-title' }, t('deleteTitle')),
      h('p', { id: 'dsr-delete-desc' }, t('deleteDesc', { title })),
      error !== undefined && h('div', { className: 'dsr-dialog-error', role: 'alert' }, error),
      h('div', { className: 'dsr-dialog-actions' },
        h('button', { ref: cancelRef, type: 'button', className: 'dsr-btn', disabled: busy, onClick: close }, t('cancel')),
        h('button', { type: 'button', className: 'dsr-btn', 'data-danger': 'true', disabled: busy, onClick: submit },
          busy ? t('deleting') : t('confirm')),
      )))
    }

    function DeleteRowAction({ sessionId, displayTitle, requestDelete, t }) {
      return h('button', {
        type: 'button',
        className: 'dsr-row-action',
        title: t('deleteTip'),
        'aria-label': t('deleteTip'),
        onClick: (event) => {
          event.stopPropagation()
          requestDelete(sessionId, displayTitle)
        },
      }, icons.trash(15))
    }

    function DeleteMenuItem({ sessionId, displayTitle, useMenuOpenState, requestDelete, t }) {
      const [, setMenuOpen] = useMenuOpenState()
      return h('button', {
        type: 'button',
        role: 'menuitem',
        className: 'dsr-delete-menu',
        onClick: () => {
          setMenuOpen(false)
          requestDelete(sessionId, displayTitle)
        },
      }, icons.trash(16), h('span', null, t('delete')))
    }

    function FooterNav({ wide, t, panels, activePanel, selectPanel }) {
      const entries = useStore(panels)
      const active = useStore(activePanel)
      const [open, setOpen] = useState(false)
      const moreRef = useRef(null)

      useEffect(() => {
        if (!open) return
        const onPointerDown = (event) => {
          if (moreRef.current !== null && !moreRef.current.contains(event.target)) setOpen(false)
        }
        const onKeyDown = (event) => { if (event.key === 'Escape') setOpen(false) }
        document.addEventListener('pointerdown', onPointerDown)
        document.addEventListener('keydown', onKeyDown)
        return () => {
          document.removeEventListener('pointerdown', onPointerDown)
          document.removeEventListener('keydown', onKeyDown)
        }
      }, [open])

      if (entries.length === 0) return null
      const primary = entries.filter(entry => entry.id === 'plugins' || entry.id === 'schedules')
      const ordered = primary.length > 0 ? primary : entries.slice(0, 2)
      const row = entry => h('button', {
        key: entry.id,
        type: 'button',
        className: 'dsr-nav-row',
        'data-active': active === entry.id ? 'true' : 'false',
        title: entry.label,
        'aria-label': entry.label,
        'aria-current': active === entry.id ? 'page' : undefined,
        onClick: () => { selectPanel(entry.id) },
      },
      h('span', { className: 'dsr-nav-icon' }, entry.id === 'plugins' ? icons.plugins(18) : entry.id === 'schedules' ? icons.schedules(18) : icons.more(18)),
      wide && h('span', { className: 'dsr-nav-label' }, entry.label))

      return h('div', { 'data-dsr-foot': '', 'data-wide': wide ? 'true' : 'false', role: 'navigation', 'aria-label': t('navLabel') },
        ordered.map(row),
        h('div', { ref: moreRef, className: 'dsr-more' },
          h('button', {
            type: 'button',
            className: 'dsr-nav-row',
            'aria-label': t('more'),
            'aria-haspopup': 'menu',
            'aria-expanded': open,
            onClick: () => { setOpen(value => !value) },
          },
          h('span', { className: 'dsr-nav-icon' }, icons.more(18)),
          wide && h('span', { className: 'dsr-nav-label' }, t('more'))),
          open && h('div', { className: 'dsr-more-menu', role: 'menu' },
            entries.map(entry => h('button', {
              key: entry.id,
              type: 'button',
              role: 'menuitem',
              className: 'dsr-menu-item',
              onClick: () => { setOpen(false); selectPanel(entry.id) },
            },
            h('span', { className: 'dsr-nav-icon' }, entry.id === 'plugins' ? icons.plugins(16) : entry.id === 'schedules' ? icons.schedules(16) : icons.more(16)),
            h('span', null, entry.label)))),
        ))
    }

    function applyStyles() {
      if (document.querySelector('style[data-dsh-ui-refresh]') !== null) return () => {}
      const style = document.createElement('style')
      style.dataset.dshUiRefresh = ''
      style.textContent = CSS
      document.head.appendChild(style)
      return () => { style.remove() }
    }

    return {
      inject: ['slots', 'layout', 'locale'],
      apply(ctx) {
        ctx.effect(applyStyles, 'ui-refresh: styles')
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'ui-refresh: locale')
        const t = ctx.locale.bind(NS)

        const pending = createStore(undefined)
        const requestDelete = (sessionId, title) => { pending.set({ sessionId, title }) }
        const close = () => { pending.set(undefined) }

        // Panel metadata for the footer navigation, kept in sync with registrations.
        const panels = createStore([])
        const syncPanels = () => {
          const next = ctx.slots.entriesOfSlot('sidebar.panellist')
            .map(({ options }) => ({
              id: options.id,
              order: options.order ?? 0,
              label: panelLabel(ctx, options, t),
            }))
            .sort((left, right) => left.order - right.order)
          panels.set(next)
        }
        ctx.effect(() => ctx.slots.subscribe('sidebar.panellist', syncPanels), 'ui-refresh: panels')
        ctx.effect(() => ctx.locale.subscribe(syncPanels), 'ui-refresh: panel labels')
        syncPanels()

        const activePanel = {
          get: () => ctx.layout.panelInfo.getSnapshot().activePanelId,
          subscribe: listener => ctx.layout.panelInfo.subscribe(listener),
        }
        const selectPanel = id => { ctx.layout.selectPanel(id) }

        const DeleteDialogBound = () => h(DeleteDialog, {
          t, pending, close, clearPending: close,
        })

        const FooterNavBound = props => h(FooterNav, {
          wide: props.wide, t, panels, activePanel, selectPanel,
        })

        const DeleteRowBound = props => h(DeleteRowAction, { ...props, requestDelete, t })
        const DeleteMenuBound = props => h(DeleteMenuItem, { ...props, requestDelete, t })

        ctx.effect(() => installTitlebarMenu(ctx, t), 'ui-refresh: caption navigation')

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay', id: 'ui-refresh-delete-dialog', order: 700, locale: NS,
        }, DeleteDialogBound))

        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action', id: 'ui-refresh-footer-nav', order: 1_000, locale: NS,
        }, FooterNavBound))

        ctx.slots.inject('sidebar.workspaces.session.row.action', () => ctx.slots.register({
          name: 'sidebar.workspaces.session.row.action', id: 'ui-refresh-delete', order: 300, locale: NS,
        }, DeleteRowBound))

        ctx.slots.inject('sidebar.workspaces.session.menu.item', () => ctx.slots.register({
          name: 'sidebar.workspaces.session.menu.item', id: 'ui-refresh-delete', order: 500, locale: NS,
        }, DeleteMenuBound))
      },
    }
  },
})
