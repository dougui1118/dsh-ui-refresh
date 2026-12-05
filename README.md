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
