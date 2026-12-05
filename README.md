# dsh-ui-refresh

DeepSeek Harness Web GUI 的界面焕新插件。它保留宿主自带的各个视图，只重画这些视图**外面的框架**：应用内容卡片、工作区工具栏、侧边栏底部导航，以及会话列表的每一行（并为每行加上删除入口）。

## 安装

本插件是纯 JavaScript 包，**无第三方依赖、无构建步骤**，克隆下来即可安装。

### 方式一：从本地目录安装（推荐）

```powershell
git clone https://github.com/dougui1118/dsh-ui-refresh.git
```

打开 DSH 的 **插件（Plugins）** 面板 → **添加插件** → 选择上面克隆出来的目录。安装后新开一个会话即可生效。

### 方式二：挂进 profile 的依赖（手动，进阶）

如果你已经在用 `link:` 方式管理本地插件，可以在 profile 的 `package.json` 里同时补两处：

```json
{
  "dsh": {
    "profile": {
      "bundles": ["@local/dsh-ui-refresh"]
    }
  },
  "dependencies": {
    "@local/dsh-ui-refresh": "link:C:/path/to/dsh-ui-refresh"
  }
}
```

改完在 profile 目录执行 `pnpm install`，再重启 DSH。

> 包名之所以是 `@local/dsh-ui-refresh`，是因为它按「本地链接」方式开发，没有发布到 npm registry。安装时请按目录或链接引入，不要指望能在 npm 上搜到它。手动改 profile 属于进阶操作，改错会让 profile 加载失败；拿不准就用方式一。

### 方式三：把下面的提示词交给 AI，让它代装

不想自己动手的话，把整段复制给你正在用的 AI（DSH 里的 agent 最合适，它手里就有插件管理器工具）：

```text
请帮我安装一个 DeepSeek Harness（DSH）插件：dsh-ui-refresh
仓库：https://github.com/dougui1118/dsh-ui-refresh

按下面做，不要自由发挥：
1. git clone 到固定的本地目录，例如 ~/dsh-plugins/dsh-ui-refresh。
   不要克隆进 DSH 的安装目录，也不要放进 profile 目录。
2. 用 DSH 自带的插件管理器安装这个目录：
   调用 plugin_manager 工具，action=install_bundle，target=克隆目录的绝对路径。
   - 不要手改 profile 的 package.json 或 cordis.patch.yml；
   - 不要在 profile 目录里执行 pnpm install。
3. 按工具返回值下结论，不要猜：
   - application=applied 才算装好；
   - 返回 restart-required，就告诉我需要重启 DSH 才生效；
   - 返回 failed，或出现 pendingBuilds，就原样贴给我并停下，
     不要自行批准任何构建脚本。
4. 装完确认插件清单里出现 @local/dsh-ui-refresh，
   并提醒我新开一个会话才能看到界面效果。
5. 只做这一步，不要顺手改其它插件或我的配置。
```

> 这段提示词依赖 DSH 自带的插件管理器。如果你把它交给的是没有该工具的 AI（比如普通终端里的别的 agent），它会退化成手动路径：克隆 → DSH「插件」面板 →「添加插件」→ 选目录。提示词里特意写了「不要手改 profile」，就是防止它用错方式把你的 profile 改坏。

## 它改了什么

- 重新绘制外围布局：内容卡片、工作区工具栏、侧边栏底部导航分组（插件 / 自动化任务 / 工作台 / 进入 AI / 更多）。
- 侧边栏的每个会话行都多了一个 **删除** 动作，中文、英文界面都有对应文案。
- 宿主自己的视图一个都没有重写，只是把框架套在它们外面。

## 插件结构

DSH 的 bundle 分为宿主半边与浏览器半边，本仓库按此约定组织：

| 文件 | 作用 |
| --- | --- |
| `index.js` | 宿主半边。注册需要鉴权的 `POST /api/ui-refresh/session-delete` 路由，并负责浏览器做不到的那件事：真正删除已保存的会话。 |
| `client.js` | 浏览器半边。替换外围框架、渲染删除入口，通过 `window.__ModuleLoader__` 加载。 |
| `cordis.patch.yml` | bundle 补丁，把这个插件插入 profile 的加载树。 |
| `locale/*.json` | 界面文案。 |
| `icon.svg` | 插件管理器里显示的图标。 |

## 会话删除是怎么工作的

活着的会话不能在其日志文件仍被写入时直接删除，所以宿主半边把两种情况分开处理：

- **活会话**：先通过工作区注册表归档（会停掉它正在跑的工作），记入待删除集合（tombstone），等它的 agent 被释放后、或下次启动时再清理。
- **冷会话**：直接删除所在目录。

待删除集合会持久化到 `$DSH_HOME/.dsh-ui-refresh-deletions.json`，因此上一次没删完的会在下次启动时自动重试。只有路径正好等于 `<会话目录>/<会话 ID>/` 时才允许删除，其它路径一律拒绝 —— 绝不会照着路径片段乱删。

## 注意事项

- Windows 在会话释放后可能还会短暂占用日志句柄，所以清理动作会重试，最多持续 20 秒；超时后会留下 tombstone，交给下次启动继续处理。
- 删除会话是破坏性操作，没有撤销。被删会话的对话记录无法恢复。
- 与其它 bundle 一样，它是通过 profile 的 `dsh.profile.bundles` 挂载生效的。
