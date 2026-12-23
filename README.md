# dsh-github-lite · 轻量 GitHub 工作台（DSH 插件）

> 以 [ItQianChen/dsh-github-flow](https://github.com/ItQianChen/dsh-github-flow) 为参照，为 DeepSeek Harness（DSH）重写的**极小依赖** GitHub 插件：  
> **10 个原生工具 / 59 个 action** 让 Agent 动手，**零 npm 运行时依赖**的 Host + Web Client 给人类看 PR / Issue / Actions / 本地 Git。

- 版本：`1.0.1`（修复「gh 已安装并登录但面板显示未连接」；对标参考仓库 `v0.9.0`）
- 已验证的宿主：DSH `0.3.0-rc.5`，`desktop` profile（Windows）
- 插件类型：DSH Cordis bundle，Host 入口 + Web Client 入口（`dsh.client.platform: "web"`）
- 本机安装位置（也是本次的交付目录）：`D:\AI\workspace\dsh-github-lite`

![GitHub 轻量工作台总览](docs/screenshots/dash-overview.png)

---

## 0. 前提与边界（先看这一节）

| 事项 | 本次采用的假设 / 事实 |
| --- | --- |
| 目标平台 | 请求中的“目标插件平台”占位符未填写；按本机实际环境，假定为 **DSH 0.3.0-rc.5 的 Cordis bundle 插件（Host + Web Client）** |
| 交付目录 | 请求中的交付目录占位符未填写；采用 **`D:\AI\workspace\dsh-github-lite`** |
| 参考对象 | `ItQianChen/dsh-github-flow` 的 `v0.9.0` 源码与 README（只做只读比对，未复制其代码） |
| GitHub 访问 | 复用宿主已登录的 `gh` CLI（`gh auth login`），插件**不保存任何 Token** |
| 本机现状 | **已安装 GitHub CLI 2.108.0 并登录**（账号 `white-elephant-li`）。早期交付时未安装，界面与写流程用**仓库内自带 mock `gh`** 验证；`v1.0.1` 起已用真实 `gh` 验证账号与只读概览；写操作与各详情页仍未在真实仓库上逐个实测 |
| 界面验证方式 | 当前桌面会话未授予 DSH 窗口的 CUA 访问（超时），因此截图来自**仓库内预览 harness**（真实 `client.js` + 真实 Host 服务 + DSH 自带 React 19 + mock `gh`）。实机槽位注册已通过 DSH 调试接口确认（见 §10） |

> 换成真实环境只需：安装 `gh` → `gh auth login` → 在 DSH「插件」页确认 `dsh-github-lite` 已启用 → 左侧栏点 GitHub 图标。v1.0.1 起，即使 DSH 进程的 PATH 不含 GitHub CLI，插件也会自动查找常见安装位置，**无需为 gh 重启 DSH**。

---

## 1. 设计取舍（TL;DR）

| 取舍 | 做法 | 原因 |
| --- | --- | --- |
| **少依赖** | 零 npm 依赖；Host 只用 Node 内置模块；Client 是单个通过 `window.__ModuleLoader__.load` 注册的普通 JS bundle；构建脚本 `scripts/build-client.mjs` 也是零依赖 | 不需要 pnpm / TypeScript / tsdown 工具链，安装即用，审计面小 |
| **少概念** | `gh` 子进程（`execFile` 参数数组，无 shell）+ 本地 `git`；一个 Host 服务 `GithubLite`；一个 Web API `/api/github-lite` | 所有 GitHub 语义复用 `gh`，不重写 REST 客户端 |
| **人看板，Agent 动手** | Web 面板对 GitHub **只读**；写操作全部在 Agent 工具里，经审批与审计；面板每个详情底部提供「复制审查/修复/排查提示词」交给 Agent | 不把“写 GitHub”藏进 UI 按钮，保留审批/审计闭环 |
| **短上下文** | 长尾领域不单独造工具：`github_api(action:"rest"|"graphql")` 兜底；失败日志按锚点裁剪；工具输出统一限长 | 参考插件 19 工具 / 107 action，很多场景低频；需要时用逃生门 |
| **新鲜度靠 SWR** | 本地快照秒开 + 后台按需刷新；同步策略（实时快照 / 定时 / 仅手动）存浏览器；不做 `.git` 文件监听 | 不引入常驻 watcher 的资源与跨平台复杂度；切换分支等本地操作后立即刷新 |
| **中文单语 UI** | 界面、提示、错误文案均为中文；DSH 插件条目名/描述提供 zh/en（`locale/`） | 减少多语言文案维护面 |

---

## 2. 功能清单

### 2.1 Agent 工具（10 个工具 · 59 个 action）

| 工具 | action | 说明 |
| --- | --- | --- |
| `github_pr` | `list` `view` `diff` `checks` `create` `edit` `comment` `review` `merge` `ready` `revert` `update_branch` `checkout` `status` | PR 全生命周期；`review` 支持 `comments:[{path,line,body}]` 行级评注（≤50 条一次提交） |
| `github_issue` | `list` `view` `create` `edit` `comment` `close` `reopen` `develop` | Issue 流转；`develop` 从 Issue 创建并切到本地开发分支 |
| `github_run` | `list` `view` `log_failed` `rerun` `cancel` `trigger` `workflow_list` `workflow_view` | Actions 排障与治理；`log_failed` 只提取失败片段（锚点：`FAIL` / `error` / `AssertionError` / `##[error]` 等，找不到锚点回退到日志尾部） |
| `github_repo` | `view` `readme` `read_file` `read_dir` `search_code` `search_repos` `search_issues` `search_prs` `list_local` | 仓库元数据、免 clone 读远端文件/目录、全局搜索；`list_local` 列出工作区里发现的本地仓库 |
| `github_release` | `list` `view` `create` `upload` `download` `delete` | Release 与资产；`download` 默认落到插件数据目录的 `downloads/`，可传 `dir` |
| `github_label` | `list` `create` `edit` `delete` `clone` | 标签治理；`clone` 跨仓库复制标签体系 |
| `github_secret` | `list` `get` `set` `delete` | Actions Secret / Variable；`set` 的 Secret **经 stdin 传入**，不进 argv；`get` 只返回值，Secret 本身不可读 |
| `github_status` | `view` | 插件自身状态：版本、gh/git 路径与登录、工作区、当前 profile 配置摘要 |
| `github_api` | `rest` `graphql` | **逃生门**：任意 GitHub REST / GraphQL（经 `gh api`），覆盖 Discussions / Projects v2 / Gists / Rulesets / Cache / Codespaces 等长尾；`readOnly` 模式下不注册 |
| `github_help` | `overview` `mapping` | 工具总览与「需求 → 工具」速查表 |

通用约定：

- 不传 `repo` 时自动识别当前会话工作区里本地 Git 仓库的 `origin`（GitHub 域名）；多仓库时要求显式传 `repo` 或 `local_repo`。
- `readOnly: true` 时，从工具枚举中移除全部写操作与 `github_api`；审批与审计一致。
- 工具输出统一做限长（`maxOutputChars`，默认 24,000 字符），子进程超时（`defaultTimeoutMs`，默认 30 s）。

### 2.2 Web 面板（主区域 · `github-lite`）

- **总览头部**：GitHub 账号、4 张统计卡（账号 / 我的仓库 / 本地工作区 / 待办 Issue）、待办条（指派给我 / 我创建的 / 我的开放 PR）。
- **Tab**：`工作区` `仓库` `Pull Requests` `Issues` `组织`
  - 工作区：本地仓库卡片（分支、干净/改动数、关联的 `owner/repo`）、「扫描不完整」如实标记（超出扫描预算时）。
  - 仓库 / PR / Issue：带搜索过滤的列表；PR/Issue 行可打开详情。
  - 组织：我的组织列表 → 组织详情（仓库卡片 + 组织内 PR / Issue）。
- **详情弹窗**：
  - **PR**：状态、头/基分支、`+add −del`、文件数、标签、描述（Markdown 安全渲染）、关联 Issue、时间线/评论/审查、`概览` `文件` `检查` 三个标签页；`复制审查提示词`。
  - **Issue**：正文 Markdown、标签、指派人、评论；`复制调查提示词`。
  - **Run**：状态、分支、事件、耗时、重跑次数；按 job 展开步骤与状态；失败时按需提取失败日志（按钮触发，不自动拉取大日志）；`复制修复提示词`。
- **设置**（`数据同步` / `审核与权限` / `操作记录` / `GitHub CLI` / `关于`）：同步策略存浏览器（SWR 快照、定时、仅手动、回到窗口刷新）；插件配置（`ghPath` 等）保存后由 DSH `configEditor` 写入 profile 并自动重载页面。
- **操作记录（审计）**：写入类工具调用（含 `github_api` 非 GET）的本地 JSONL 日志；可按工作区/当前工作区、全部/仅高危筛选；批量选择删除、清空；展开原始参数；导出 JSON / Markdown。
- **使用指南**：快速上手 / Agent 提示词 / 界面导览 / 工具速查 / 排障。
- **同步控件**：`已是最新` / `本地快照 · 刚刚` / `后台同步中…` 状态；手动刷新按钮。
- **响应式**：≤1020px / ≤820px / ≤560px 三档断点；深/浅色通过 DSH 主题变量自动适配。

### 2.3 会话右侧栏（GitHub 标签页）

- 5 个页签：**Git**（当前仓库、分支菜单、未提交数、PR/Issue/Actions 计数、本地分支数、upstream、最新 Release、最近提交 + 「加载更多」）、**未提交**（文件状态徽标 + 点击看文件 diff）、**PR**、**Issues**、**Actions**（运行列表 + 详情 + 失败日志抽取）。
- 多本地仓库时出现仓库选择卡；选择结果按会话 + 工作区记在 `localStorage`（`ghl:repo:<sessionId>:<cwd>`）；可在下拉里重新选择。
- 分支菜单：显示本地/远端分支，工作区不干净时**前端也会拦截**切换；切换成功后刷新本地状态（后端同样拒绝脏工作区）。
- 本地详情全部来自 `git`（不访问 GitHub），远端 PR/Issue/Run 失败时只影响对应区块并显示错误/重试。
- 弹窗：PR / Issue / Run / Commit（提交元数据 + 文件列表 + 点击文件看该提交中的 diff）/ 文件 diff / 设置 / 使用指南 / 操作记录。

### 2.4 Host 能力

- 工具注册、审批闸门、审计钩子、Web API、`/gh` 斜杠指令（`/gh status`、`/gh help`）。
- `/api/github-lite`：仅 `owner`（DSH 宿主所有者）可访问；优先用宿主传入的已认证 `peer`，否则回退 `connection.admit(req)`；`POST` only。
- 目录访问边界：只允许 DSH 已注册工作区内的目录；未注册目录直接拒绝（`forbidden-workspace`）。
- 子进程安全：`execFile` 参数数组（无 shell 拼接）、Windows 走 `cmd.exe /d /s /c` 的 `.cmd/.bat` shim 时参数逐个转义、环境固定 `GIT_TERMINAL_PROMPT=0`、`gh` 凭据由 `gh` 自己管理。

---

## 3. 与参考插件（dsh-github-flow）的对比

| 维度 | 参考 `dsh-github-flow` v0.9.0 | 本插件 `dsh-github-lite` v1.0.0 | 结论 |
| --- | --- | --- | --- |
| 定位 | 全能型 GitHub 工作台 | 核心流程优先的轻量工作台 | 有意收敛范围 |
| 工具规模 | 19 个工具 / 107 个 action（含 `github_task` 任务原语、ruleset、cache、gist、discussion、project、codespace、skill、agent_task 等） | **10 个工具 / 59 个 action** + `github_api` 逃生门 | 核心已实现；长尾用 `github_api` 兜底（有意简化） |
| 源码形态 | TypeScript + tsdown 构建 + pnpm-lock | 纯 ESM JavaScript（Host）；浏览器端为单文件 bundle（源码 7 个 JS 模块 + 1 个 CSS） | 更少工具链 |
| npm 依赖 | 有（peer `@deepseek-ai/cordis`、`@deepseek-ai/schemastery` 等）+ 构建期依赖 | **0**（`package.json` 无 dependencies / devDependencies） | 更少供应链 |
| Client 构建产物 | `lib/client.js` 约 551,000 字符（0.9.0 实测） | `client.js` 259.4 KB（含 75.3 KB 内联 CSS，未压缩） | 约一半体积 |
| 主面板 Dashboard | 有（工作区仪表盘、统计、PR/Issue 等） | 有：工作区 / 仓库 / PR / Issue / 组织 5 个 Tab + 搜索 + 统计 + 待办条 | 已实现 |
| 右侧栏 | 有（Git 面板、PR/Issue 卡片、自动监听 `.git` 变更） | 有 5 个页签；**无文件监听**，用焦点/定时/手动刷新 + 操作后立即刷新 | 已实现，自动感知简化 |
| PR 详情 | 列表/文件/检查/评论/审查等 | 同样覆盖；`review` 支持行级评注（≤50 条） | 已实现；**422 折叠 / 严重度前缀未做** |
| Issue 详情与本地开发分支 | 有 | 有（`develop`） | 已实现 |
| Actions | 运行、job/step、失败日志、重跑/取消/触发、workflow；缓存清理等 | 运行、job/step、**按锚点提取失败日志（尾部回退）**、重跑/取消/触发、workflow 列表/查看 | 核心已实现；cache 等走 `github_api` |
| 仓库/Release/标签/Secret | 有（含 fork 同步、附件下载等更多动作） | 仓库读 + 搜索；Release 6 个 action；标签 5 个；Secret/Variable 4 个（Secret 走 stdin） | 核心已实现 |
| 审批与安全 | 宿主审批 + 高危确认 + 审计 + 只读模式 | 同样具备；`approvalMode: high|all|off`；`readOnly` 移除写操作和 `github_api`；未注册目录拒绝访问 | 已实现 |
| 审计日志 | 有（`audit.ts`） | 有：JSONL、按大小滚动（`auditMaxMB`）、按 workspace/cwd 过滤、UI 导出 JSON/Markdown、删除/清空（仅本地日志） | 已实现 |
| 自更新 / 版本检查 | 有（`updater.ts` / `upgrade-manager.ts`） | 无 | **有意省略**：交给 DSH 插件管理 |
| 任务级原语 / 审查规则 | `github_task`（review_pr 等）、`AGENTS.md` 审查规则 | 无；Agent 自由组合工具 + 「复制提示词」 | **有意省略** |
| 文件监听（`.git` watcher） | 有（毫秒级自动对齐） | 无 | **有意省略**（复杂度/资源） |
| 多语言 | 有 locale 资源 | UI 中文；插件条目 zh/en | 有意简化 |
| 遥测 | 有 `telemetry.ts` | 无 | 有意省略（隐私默认更保守） |
| 测试 | 参考仓库自带测试（50+） | **21 项 Host 测试** + 客户端 bundle 模拟（`test/client-sim.mjs`）+ **32 个预览场景**（真实浏览器无头驱动，32 张截图） | 覆盖面不同，详见 §10 |
| 斜杠指令 | `/gh` 系列 | `/gh status`、`/gh help` | 已实现最小集 |
| 最低 DSH | 0.2.2-rc.5 | 0.3.0-rc.5（仅在此版本验证） | — |

**明确未实现 / 有意简化（及原因）**

1. **长尾领域的独立工具**（Discussions / Projects v2 / Gists / Rulesets / Cache / Codespaces / Skills / Agent tasks）：低频、API 变动大，独立工具会膨胀 Agent 上下文与维护面 → `github_api` 可按需调用任意 REST/GraphQL。
2. **`github_task` 任务级原语、严重度前缀规范化、422 行级评注折叠**：需要额外规则/重试语义；保持“请求即事实”，由 Agent 组织调用。
3. **`.git` 文件监听器**：避免常驻 watcher；SWR 快照 + 窗口焦点/定时/手动刷新已覆盖主要场景；分支切换/切仓库后立即重取。
4. **自更新与版本检查**：插件升级交给 DSH 的插件管理，不再自带下载/替换逻辑。
5. **多语言 UI** 与 **遥测**：单语减少文案维护；不收集任何使用数据。
6. **PR/Issue 附件自动下载**：只做安全的外链/图片渲染；不把远端内容写入本地。
7. **测试不引入 vitest 等框架**：自写 40 行断言 runner，保持零依赖。

---

## 4. 安装与启用

### 4.1 前置

1. **DSH**：`0.3.0-rc.5` 或兼容版本，已打开桌面端（或带 Web 前端的 profile）。
2. **Git**：命令行可用（`git --version`）。
3. **GitHub CLI**：安装 `gh` 并完成登录：
   ```bash
   winget install --id GitHub.cli        # Windows 示例；其他平台见 cli.github.com
   gh auth login                          # 选择 GitHub.com → 按提示登录
   gh auth status                         # 确认已登录
   ```
   > 本插件只调用 `gh` 并复用它的登录态，不读取、不保存 Token 文件。

### 4.2 安装到 DSH（本机 desktop profile 已按此完成）

**方式 A（推荐，GUI）**：DSH → 插件（Plugins）→ 安装插件 / 安装 bundle → 选择本地目录 `D:\AI\workspace\dsh-github-lite` → 启用 `dsh-github-lite`。

**方式 B（本机实际使用的 `plugin_manager` 工具）**：

```text
plugin_manager action="install_bundle" target="D:\AI\workspace\dsh-github-lite"
```

它会在 profile `C:\Users\39002\.dsh\profiles\desktop\package.json` 中写入（已写入）：

```json
{
  "dependencies": { "dsh-github-lite": "link:D:/AI/workspace/dsh-github-lite" },
  "dsh": { "profile": { "bundles": [ "…", "dsh-github-lite" ] } }
}
```

`dsh-github-lite` bundle 的 `cordis.patch.yml` 会插入一行 Host 插件：

```yaml
- insert:
    - id: github-lite
      name: dsh-github-lite
      config:
        ghPath: gh
        gitPath: git
        readOnly: false
        approvalMode: high
        auditEnabled: true
        auditMaxMB: 4
```

启用该行后：Host 注册 10 个工具；Client bundle 在页面模块图中注册左侧 `GitHub` 入口、主面板 `github-lite` 与右栏 `dsh-github-lite` 标签页。
（修改 `package.json` 的 `dsh.client` 后需让条目重启一次：在插件页关闭再启用，例如 `plugin_manager set_plugin target="include:github-lite" enabled=false` 再 `enabled=true`。）

### 4.3 开始使用

1. 左侧栏点击 **GitHub**（位于 Plugins / 任务看板之后，`order: 19`）→ 打开「GitHub 工作台」。
2. 首次加载会读取 `gh` 账号与你的仓库/PR/Issue；工作区标签列出本地 Git 仓库与它们关联的 GitHub 仓库。
3. 在会话右侧栏（侧栏右侧的 GitHub 标签页）选择本地仓库 → 查看 Git / 未提交 / PR / Issues / Actions。
4. 让 Agent 干活，例如：`用 github_pr 看一下当前仓库打开的 PR，挑一个帮我 review`。

> 未安装 `gh` 时，面板会显示「gh 未安装」的引导卡片（含安装命令/重试），不会崩溃；Agent 工具则返回结构化的 `gh-missing` 错误。

### 4.4 卸载 / 停用

- GUI：插件页关闭或卸载 `dsh-github-lite`；或
- `plugin_manager set_plugin target="include:github-lite" enabled=false`（停用 Host 条目）；或
- 从 profile 的 `dependencies` 与 `dsh.profile.bundles` 移除 `dsh-github-lite`。
- 本地数据由你自行清理：`%USERPROFILE%\.dsh\data\dsh-github-lite\`（审计日志等）、浏览器 `localStorage` 中 `ghl:*` 键。

---

## 5. 配置

默认值见 `index.js` 的 `DEFAULTS`；可在 profile 的插件行（`github-lite.config`）修改，或通过面板「设置 → GitHub CLI / 审核与权限」保存（由 `configEditor` 写回 profile 并重载页面）。

| 配置项 | 默认 | 说明 |
| --- | --- | --- |
| `ghPath` | `"gh"` | `gh` 可执行文件路径。默认 `gh` 时：**先在 PATH 中查找；找不到再自动查找常见安装位置**（Windows：`C:\Program Files\GitHub CLI\gh.exe`、`%ProgramFiles(x86)%\GitHub CLI\gh.exe`、WinGet Links / winget Packages、`%LOCALAPPDATA%\Programs\GitHub CLI\gh.exe`、Scoop、Chocolatey；macOS / Linux：`/opt/homebrew/bin`、`/usr/local/bin`、`/usr/bin`、`~/.local/bin` 等），因此 GUI 启动的 DSH 即使继承了不含 GitHub CLI 的旧 PATH 也能连上。填绝对路径则原样使用。设置 → GitHub CLI 会显示**当前解析到的可执行文件及来源** |
| `gitPath` | `"git"` | `git` 可执行文件路径 |
| `defaultTimeoutMs` | `30000` | 子进程超时（毫秒，最小 1000） |
| `maxOutputChars` | `24000` | 工具输出限长 |
| `defaultListLimit` | `20` | 列表默认条数（1..100） |
| `cacheTtlMs` | `15000` | Host 内存缓存 TTL；面板 SWR 快照的 TTL 同源 |
| `readOnly` | `false` | `true` 时不注册写操作与 `github_api`（只读） |
| `approvalMode` | `"high"` | `high`：只对高危写操作请求人工审批；`all`：所有写操作；`off`：不用宿主审批（高危仍受 `confirm:true` 兜底） |
| `auditEnabled` | `true` | 是否写审计 JSONL |
| `auditMaxMB` | `4` | 审计文件大小上限（1..64），超出按 75% 预算滚动 |
| `proxyUrl` | `""` | 传给 `gh` 子进程的代理（`HTTPS_PROXY`/`HTTP_PROXY` 环境变量仍可作为回退） |
| `dataDir` | `""` | 插件数据目录；空则 `%DSH_HOME%`（默认 `~/.dsh`）下 `data/dsh-github-lite` |

**浏览器本地偏好（不进 profile）**：`ghl:sync:v1` 同步设置、`ghl:snap:v1:*` 页面快照、`ghl:repo:<sessionId>:<cwd>` 右栏仓库选择。

**高危动作示例**：`github_pr` 的 `merge` / `revert` / `checkout(force)`、`github_issue` 的 `close` / 删除类、`github_release.delete`、`github_label.delete`、`github_secret` 写操作、`github_api` 的非 GET 等。审批被拒绝时工具返回 `APPROVAL_REJECTED`，不会重试。

---

## 6. 使用指南（界面）

| 场景 | 入口 |
| --- | --- |
| 账号全景 / 工作区列表 / 仓库搜索 | 左侧栏 **GitHub** → 工作台 |
| 打开某个 PR / Issue / Run 的详情 | 对应列表点击行 |
| 让 Agent 审查 PR / 调查 Issue / 排查 CI | 弹窗底部「复制审查提示词 / 复制调查提示词 / 复制修复提示词」 |
| 查看本地提交及文件级 diff | 右栏 **Git → 最近提交** 点击某条；再点文件 |
| 查看未提交改动 | 右栏 **未提交** → 点击文件行 |
| 切换分支 | 右栏仓库卡的分支下拉（脏工作区会被拦截） |
| 失败日志 | Run 详情底部 **提取失败日志**（按需加载，只截取失败片段） |
| 修改同步策略 | 工作台右上 **设置 → 数据同步** |
| 查看谁在何时改过 GitHub | 工作台右上 **操作记录**（仅写入类工具） |

更多图解见 [docs/DETAIL.zh.md](docs/DETAIL.zh.md)；英文简版见 [docs/DETAIL.md](docs/DETAIL.md)。

---

## 7. 目录结构

```text
D:\AI\workspace\dsh-github-lite\
├─ README.md                    本文件（交付说明、对比、安装、验证）
├─ package.json                 插件清单：main / exports / dsh.bundle.patch / dsh.client.platform: "web" / scripts
├─ index.js                     ★ Host 入口：配置归一化、工具注册、审批闸门、审计钩子、Web API、/gh 指令
├─ cordis.patch.yml             bundle 补丁：插入 id=github-lite 的 Host 插件行与默认配置
├─ icon.svg                     插件图标
├─ client.js                    ★ 构建产物：浏览器端单文件 bundle（259.4 KB，含内联 CSS）
├─ client\                      ★ 浏览器端源码（构建时按文件名排序拼接）
│  ├─ 00-core.js                API 封装、SWR useResource/useAutoRefresh、格式化、toast、图标表、clipboard
│  ├─ 10-ui.js                  基础组件：Modal、Markdown 安全渲染、DiffView、Skeleton、ErrorBox、EmptyState、各状态徽标
│  ├─ 20-modals-detail.js       PR/Issue/Run/Commit/FileDiff 详情弹窗
│  ├─ 25-modals-system.js       设置 / 使用指南 / 审计 弹窗 + ModalHost + 导出下载
│  ├─ 30-dashboard.js           主面板 Dashboard 与各 Tab（工作区/仓库/PR/Issue/组织）
│  ├─ 40-rightbar.js            会话右侧栏 GitHub 标签页（5 个页签、仓库选择、分支菜单、提交列表）
│  ├─ 90-register.js            注册：CSS、sidebar.panellist、main、sidebarRightTabs、右栏插槽
│  └─ styles.css                全部样式（只使用 DSH 主题变量 --dsw-alias-*；含深色与响应式）
├─ lib\
│  ├─ gh.js                     gh 子进程运行器、错误分类、代理与 Windows shim、工作目录解析
│  ├─ git.js                    本地 git 封装（status/branches/switchBranch/log/commitDetail/fileDiff）+ 有界仓库发现 discoverLocalRepos
│  ├─ github.js                 ★ GithubLite 服务：overview / repo / PR / Issue / Run / commits / orgs / search 等数据整形
│  ├─ tools.js                  ★ 10 个工具的定义与 handler、风险分类、写操作判定、readOnly 过滤、HELP 文案
│  ├─ routes.js                 Web API `/api/github-lite` 的 op 分发与配置读写；`/gh status|help` 文本
│  └─ audit.js                  JSONL 审计存储：追加、读取、按大小滚动、删除、清空、Markdown 导出支持
├─ scripts\
│  └─ build-client.mjs          零依赖构建：拼接 client/*.js、内联 CSS、node --check 校验
├─ test\
│  ├─ run.mjs                   21 项 Host 测试（mock gh + 临时 git 仓库）
│  ├─ client-sim.mjs            客户端 bundle 模拟：注册、工厂执行、apply、样式注入、主题 token、无硬编码色值
│  ├─ mock-gh.mjs / .cmd / .sh  可执行的 mock GitHub CLI（repo/PR/Issue/Run/org/search/release/label/secret…）
│  └─ preview\                   ★ 仅开发用预览 harness（不进运行时）
│     ├─ prep.mjs               从本机 DSH 安装中拷贝自带的 React 19 chunks 到 test/.tmp-preview/react（需 Electron-as-Node）
│     ├─ server.mjs             本地预览服务器：托管 client.js + harness，并用真实 Host 服务 + mock gh 回答 /api/github-lite
│     ├─ index.html / loader-bootstrap.js / harness.js / harness.css
│     └─ shot.mjs               无头 Edge + 原生 CDP 驱动：32 个场景、点击交互、截图、控制台错误采集
├─ docs\
│  ├─ DETAIL.zh.md / DETAIL.md  图文功能导览（中 / 英）
│  └─ screenshots\*.png         13 张界面截图（由预览 harness 生成）
├─ locale\                      zh.json / en.json（DSH 插件条目的名称与描述）
└─ .gitignore
```

**关键文件角色**

| 文件 | 角色 |
| --- | --- |
| `index.js` | Host 入口；导出 `name`、`inject: ['tools']`、`apply(ctx, config)`；负责生命周期清理 |
| `lib/tools.js` | 工具 JSON Schema、handler 路由、`classifyRisk` / `isWriteCall`、只读裁剪 |
| `lib/github.js` | 唯一的 GitHub 数据整形层；缓存、工作区注册校验、仓库关联 |
| `lib/routes.js` | 面板 API 的所有 op：`overview` `repo` `commits` `switch-branch` `pr` `issue` `run` `run-log` `commit` `file-diff` `orgs` `org` `audit*` `config-*` |
| `client/90-register.js` | 三个注册面：`sidebar.panellist`（id `github-lite`）、`main`（key `github-lite`）、`sidebarRightTabs`（id/kind `github-lite`，`priority:'extension'`），以及 body/title 插槽 key `dsh-github-lite` |
| `client.js` | 唯一被 DSH 页面加载的浏览器端产物（`exports.name = 'dsh-github-lite'`、`inject = ['slots','sidebarRightTabs','sidebarRight']`、`apply`） |
| `scripts/build-client.mjs` | 改完 `client/` 后运行 `node scripts/build-client.mjs` 重新生成 `client.js`（必须提交构建产物，DSH 直接加载 `client.js`） |

---

## 8. 开发

```powershell
cd D:\AI\workspace\dsh-github-lite

# 1) 构建浏览器端 bundle（零依赖）
node scripts/build-client.mjs        # 或 npm run build

# 2) 运行全部自动化检查（Host 21 项 + 客户端模拟）
node test/run.mjs                    # 或 npm test  （= run.mjs + client-sim.mjs）
node test/client-sim.mjs

# 3) 开发用预览 harness（不需要 live DSH 也能看界面；用真实 Host 服务 + mock gh）
#    首次：把本机 DSH 自带的 React chunks 复制到 test/.tmp-preview/react
$env:ELECTRON_RUN_AS_NODE='1'; & 'C:\Users\39002\AppData\Local\Programs\DeepSeekHarness\DeepSeek Harness.exe' test/preview/prep.mjs
node test/preview/server.mjs        # 终端 A：http://127.0.0.1:54799/
node test/preview/shot.mjs          # 终端 B：无头 Edge 跑 32 个场景 → test/.tmp-preview/shots/*.png
node test/preview/shot.mjs dash-pr  # 只跑名字包含 dash-pr 的场景
```

说明：

- 预览 harness 只是开发工具：它不参与插件安装，也不被 Host 加载；`test/.tmp-preview/` 已被 `.gitignore` 忽略（属 `test/.tmp*`）。
- 预览服务器通过 `/api/github-lite` 直接调用 `lib/github.js` 的 `GithubLite`（`ghPath` 指向 `test/mock-gh.cmd`），不触碰真实 DSH 会话与真实 GitHub。
- 修改 `client/` 后必须重建 `client.js`；DSH 的 HMR 监听 bundle 产物，重建后 live 页面会热替换模块（本次调试即如此生效）。

---

## 9. 数据与隐私

| 数据 | 位置 | 说明 |
| --- | --- | --- |
| gh 登录态 / Token | 由 GitHub CLI 管理（系统 keyring / `~/.config/gh`） | 插件不读取、不复制、不落盘 |
| 审计日志 | `%DSH_HOME%\data\dsh-github-lite\audit.jsonl`（`DSH_HOME` 默认 `~/.dsh`） | 仅写入类工具调用：`tool` `action` `args` `repo` `workspace` `cwd` `risk` `decision` `outcome` `error`；不含子进程 stdout。`github_secret(action:"set")` 的 `value` 在落盘前被替换为 `***`。**注意**：`github_api` 的请求参数（含 `body`，上限 4000 字符）会原样记录，使用逃生门时不要经它传递凭据/Token |
| 页面快照缓存 | 浏览器 `localStorage`（`ghl:snap:v1:*`） | 用于秒开；清理站点数据或点「刷新」即更新 |
| 同步偏好 / 右栏仓库选择 | 浏览器 `localStorage`（`ghl:sync:v1`、`ghl:repo:*`） | 仅本机 |
| Release 下载文件 | `<dataDir>/downloads/…` | 仅在你调用 `github_release(action:"download")` 时产生 |

安全要点：

- Web API 仅宿主 `owner` 可访问（401/403/503 分类），面板内不提供任何 GitHub 写操作按钮。
- 工具写操作默认受审批闸门（`approvalMode: high`）；无法弹审批时高危动作仍需 `confirm:true`；拒绝返回 `APPROVAL_REJECTED`，不自动重试。
- `github_api` 的 `GET`/`HEAD` 视为只读；其他方法视为写操作（受审批/审计/`readOnly` 约束）。
- 所有路径访问先验证位于 DSH 已注册工作区内；相对路径用于读取的工作区文件时做 `path.resolve` 边界检查。
- `execFile` 无 shell 注入面；`shell:false`（Node 默认）；`.cmd/.bat` shim 单独走受控转义。

---

## 10. 验证记录（本次真实执行结果）

### 10.1 自动化

| 检查 | 结果 |
| --- | --- |
| `node test/run.mjs`（Host，mock gh + 临时 git 仓库） | **21 / 21 通过**（含新增：gh 解析优先 PATH、其次常见安装位置自动发现、显式路径原样使用、`not logged in` 归类为 `gh-auth`；以及原有的 gh runner、overview、repo overview、未注册目录拒绝、PR/Issue/Run 详情、失败日志锚点与尾部回退、本地 commit/diff、脏工作区拒绝切分支与切换、orgs/search、审计 CRUD+导出、风险分类、工具注册/只读/高危 confirm、Secret 走 stdin 不进 argv 且审计脱敏、issue develop、repo 读工具、readOnly、api/help、`/gh status`） |
| `node test/client-sim.mjs`（客户端 bundle 模拟） | **通过**：`window.__ModuleLoader__.load` 捕获成功；`factory` 可执行；导出 `{name:'dsh-github-lite', inject:['slots','sidebarRightTabs','sidebarRight'], apply}`；`apply` 注入样式并注册 `sidebar.panellist` / `main` / `sidebarRightTabs` / 右栏 body+title；CSS 无硬编码 hex 颜色（全部 `--dsw-alias-*` / `color-mix`） |
| `node test/preview/shot.mjs`（无头 Edge + 真实 `client.js` + 真实 Host 服务 + mock gh） | **32 / 32 场景通过**；覆盖 Dashboard 5 个 Tab、PR/Issue/Run/Commit/FileDiff/Settings（含 GitHub CLI 解析路径显示）/Help/Audit 弹窗、右栏 5 个页签、分支菜单、仓库选择、搜索空态、深色主题、760px 窄屏、加载/错误状态；唯一控制台信息是 harness 未提供 favicon 的 404（不影响功能） |
| 截图 | `docs/screenshots/*.png` 共 13 张；全部来自上述 harness（不是实机窗口截图，见 §0） |

> 预览 harness 使用 DSH 自带的 React 19 chunks 与模拟的 `--dsw-alias-*` 主题变量（浅色/深色两套）。真实 DSH 主题的具体色值/字体/间距可能略有差异；组件只读取变量，不写死颜色。

### 10.2 实机（live DSH）验证

| 检查 | 结果 |
| --- | --- |
| 安装 bundle（`plugin_manager install_bundle`） | `enabled: true`，`application: "applied"` |
| 启用 Host 条目 `include:github-lite` | enabled，`changed: true, application: "applied"`（关闭再启用一次以重读修改后的 package.json） |
| Host 工具注册（DSH 调试接口读取工具清单） | 10 个 `github_*` 工具均出现：`github_pr` `github_issue` `github_run` `github_repo` `github_release` `github_label` `github_secret` `github_status` `github_api` `github_help` |
| Web Client 槽位（DSH 调试接口 `listSubTree`） | `sidebar.panellist` 出现 registrant `dsh-github-lite`、id `github-lite`、order 19、active:true；`main` 出现 registrant `dsh-github-lite`、key `github-lite`、active:true |
| 真实页面截图 / 实机点按 | **未完成**：桌面自动化 CUA 访问 DSH 窗口未获批准（`APP_ACCESS_TIMED_OUT`），且 DSH Web URL 需要进程内启动凭据（设计上不向 Agent 暴露，未尝试提取）。故改用预览 harness 做渲染与交互验证；live 页面的模块已被 HMR 接收（槽位 active 即证） |
| 真实 `gh` / 真实 GitHub（v1.0.1 验证） | `gh 2.108.0`，`C:\Program Files\GitHub CLI\gh.exe`，已登录 `white-elephant-li`（scopes: `gist`, `read:org`, `repo`）。在本机 DSH/Harness 进程环境（**PATH 中不含 GitHub CLI**，只有 `C:\WINDOWS…;D:\Program Files\Git\cmd;D:\Program Files\nodejs\;…`）下：修复前默认 `ghPath: "gh"` → `gh-missing`；修复后自动解析为 `C:\Program Files\GitHub CLI\gh.exe`（`ghSource: "fallback"`），`account()` 返回 `white-elephant-li`，`getOverview()` 返回 **22 个仓库、0 warnings、authError=null**；`/gh status` 输出 `gh version 2.108.0`、`✓ Logged in to github.com account white-elephant-li (keyring)`、`账号: @white-elephant-li`。修复后已重新启用 Host 条目，客户端槽位仍为 active |
| 真实 GitHub 写操作 / 详情页 | **未逐个实测**：真实账号与概览已验证；PR/Issue/Run 详情、写操作仍主要依赖 mock 数据覆盖 |

### 10.3 已修复的真实缺陷（预览/测试过程中发现）

1. `client/90-register.js` 使用了未定义的 `CSS_ID` → `apply()` 抛错导致插件完全不注册；补 `const CSS_ID = 'ghl-styles'`，并新增 `client-sim.mjs` 防止回归。
2. `package.json` 的 `dsh.client.immediately: true` 会进入 phase-one 注册屏障，普通面板不应设置；移除并重启条目后客户端成功注册。
3. Run 弹窗在数据未到/出错时访问 `run.status` → 白屏；改为 `!run` 时提前渲染加载/错误/空态。
4. 组织列表：Host `getOrgs()` 返回数组，客户端曾按 `{orgs}` 读取 → 始终显示空；客户端兼容两种形状。
5. `discoverLocalRepos` 对每个候选目录都 spawn 一次 `git`，在 300 目录的工作区上单次约 12 秒；改为先 `lstat(.git)` 文件系统预检，实测工作区扫描 **719 ms**（3 个仓库），commit 详情等操作不再超时。
6. 未提交改动的 `+0 −0` 在无 diff 统计时误导；现在仅当确有统计字段时才显示增删行数。
7. **（用户反馈）gh 已安装并登录，但刷新后仍显示「未连接」**：根因是 DSH Host 进程的 `PATH` 是安装 GitHub CLI 之前的快照（本机进程 `PATH` 里没有 `C:\Program Files\GitHub CLI`，而桌面启动的进程不会自动读取注册表里后来追加的 PATH）。插件用 `spawn('gh')` 找不到可执行文件 → `ENOENT` → `gh-missing`，客户端把它显示为「未连接」。修复：`lib/gh.js` 新增 `resolveGhPath` / `ghFallbackCandidates` —— 裸名 `gh` 先查 PATH，再自动查常见安装位置（Windows Program Files / WinGet / Scoop / Chocolatey，macOS/Linux Homebrew 等）；显式路径原样使用；错误提示、`/gh status` 与设置页显示实际解析路径及来源；新增 Host 回归测试；说明文案不再要求“重启 DSH 刷新 PATH”。见 §10.4。
8. **同一问题的残留体验**：`useResource` 在快照未过 TTL（15 s）时不会重新请求，恢复连接后立刻刷新页面仍可能在 TTL 内看到旧的「未连接」快照。改为真正的 stale-while-revalidate：非「仅手动」模式下，挂载时先显示快照、随即无条件后台重新验证；「仅手动」模式才在 TTL 内跳过请求。

---

### 10.4 排障：gh 已安装并登录，但面板显示「未连接」

**症状**：终端里 `gh auth status` 正常，但刷新 DSH 后工作台头部 Freshness 显示「未连接」、账号统计卡显示「未连接」，账号为空；右栏 PR/Issue/Actions 区域显示未检测到 GitHub CLI。

**原因**：GUI 启动的 DSH Host 进程继承的是启动时的环境变量。即使安装器已经把 `C:\Program Files\GitHub CLI\` 写入注册表 PATH，已在运行的（或由旧环境快照拉起的）DSH 进程也看不到它，`spawn('gh')` 报 `ENOENT`，插件归类为 `gh-missing`。v1.0.0 只有在 `gh` 已经在 Host 的 PATH 里才能连上，所以出现“终端已登录、插件仍显示未连接”。

**修复（v1.0.1）**：

1. 默认 `ghPath: "gh"` 时，先在 Host 进程 PATH 中按 PATHEXT（`.exe/.cmd/.bat`）查找；找不到再依次查常见安装位置：
   - Windows：`%ProgramFiles%\GitHub CLI\gh.exe`、`%ProgramFiles(x86)%\GitHub CLI\gh.exe`、`%LOCALAPPDATA%\Microsoft\WinGet\Links\gh.exe`、winget Packages 下的 `GitHub.cli_*\…\gh.exe`、`%LOCALAPPDATA%\Programs\GitHub CLI\gh.exe`、`%LOCALAPPDATA%\Microsoft\WindowsApps\gh.exe`、Scoop、Chocolatey；
   - macOS / Linux：`/opt/homebrew/bin/gh`、`/usr/local/bin/gh`、`/home/linuxbrew/.linuxbrew/bin/gh`、`/usr/bin/gh`、`/snap/bin/gh`、`~/.local/bin/gh`、`~/bin/gh`。
2. 配置里填了带目录分隔符的路径（如 `D:\tools\gh.exe`）则**原样使用**，不会被自动替换。
3. 设置 → GitHub CLI 会显示「当前解析到：`C:\Program Files\GitHub CLI\gh.exe`（自动发现）」；`/gh status` 第一行也会显示 `ghPath=gh（解析为 … · 自动发现）`，第二行显示 `gh version …`，登录行显示 `✓ Logged in … account <你的账号>`。
4. 仍未连接时：打开 设置 → GitHub CLI，把 `gh.exe` 的绝对路径填进「gh 可执行文件路径」并保存（会写回 profile 并重载）；或确认 `gh auth status` 在普通终端返回 0。提示里不再要求“安装后重启 DSH 刷新 PATH”。

**兼容性**：`gh auth status` / `gh api user` 的真实输出（`gh 2.108.0`，token 通过 keyring 由 gh 自己管理）已实测通过；GitHub CLI 的登录态完全由 `gh` 管理，插件不读取 Token。

---

## 11. 已知限制 / 后续可做

- **真实 GitHub 仅验证到账号 + 概览**：真实 `gh 2.108.0` 的 `api user`、`repo list`、搜索 PR/Issue 在概览中已跑通（22 个仓库、0 warnings）；各详情页（PR/Issue/Run/Commit/FileDiff）、写操作与 `/gh` 之外的斜杠指令仍主要由 mock 覆盖，真实输出可能有个别细节差异（尤其 GraphQL、分页、rate limit）。首次在真实环境做写操作前建议先在测试仓库验证。
- **实机窗口视觉**未直接验证（见 §0 / §10.2）；实机主题变量已按 DSH 文档名称使用（`--dsw-alias-*`），但字体/行高以实际 shell 为准。
- 大仓库/超大 PR 的 diff 会被截断（`maxBuffer` / 展示行数上限）；这是有意的资源保护。
- `github_release download` 默认写入插件数据目录；需要自定义路径时请传 `dir`。
- 未实现参考插件的自更新、watcher、任务原语、严重度规范化、422 折叠、多语言 UI、遥测；原因见 §3。
- `github_api` 是逃生门，不做逐字段校验；Agent 在 `readOnly` 模式下无法使用它。
- 交付目录的 git `origin` 指向**演示仓库** `https://github.com/octocat/hello-world.git`（为了让本机 mock 数据与右栏关联起来）；正式使用时请改回自己的仓库：`git remote set-url origin <你的仓库>`。

---

## 12. 许可

MIT（与参考项目同类许可；本实现为独立重写，未复制参考仓库代码）。
