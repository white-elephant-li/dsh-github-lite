# dsh-github-lite · DeepSeek Harness 的轻量 GitHub 工作台

`dsh-github-lite` 是 DeepSeek Harness（DSH）的 Cordis bundle 插件：它在 DSH 左侧栏提供 GitHub 工作台，在会话右侧栏提供 GitHub 标签页，并给 Agent 提供 **10 个 GitHub 工具（59 个 action）**。插件通过 GitHub CLI（`gh`）访问 GitHub，复用 `gh` 已登录的凭据，不在插件配置中保存 Token；Host 与浏览器端均无 npm 运行时依赖。

- **给 Agent**：PR、Issue、Actions、仓库、Release、标签、Secret / Variable 等工具，以及 REST / GraphQL 逃生门。
- **给使用者**：工作区、仓库、Pull Request、Issue、组织、Actions 运行、提交与文件 Diff 的只读查看；复制面向 Agent 的审查、跟进与修复提示词。
- **可控**：面板不向 GitHub 写入；GitHub 写操作只经 Agent 工具发起，支持审批模式、只读模式和本地操作记录。

## 功能特性

- **Agent 工具**：10 个工具、59 个 action（详见[工具一览](#工具一览)）。不传仓库参数时，从当前工作区的本地 Git 仓库 `origin` 自动识别 `owner/repo`。
- **工作台**：左侧栏 **GitHub** 入口。包含统计卡、待办条，以及工作区、仓库、Pull Requests、Issues、组织五个标签页和搜索框。
- **详情视图**：PR（概览、文件、检查、评论与审查）、Issue（正文、评论）、Actions Run（Job、步骤、失败日志）、Commit、文件 Diff。
- **会话右侧栏**：Git、未提交、PR、Issues、Actions 五个页签；支持多仓库选择、切换本地分支、查看最近提交与文件 Diff。
- **安全与审计**：对 GitHub 只读的界面；GitHub 写操作由审批配置约束，并记录到本地操作记录（可筛选、导出、清理）。
- **轻量**：Host 为纯 Node ESM；浏览器端是单个 `client.js`（约 259 KB，含内联样式）；构建脚本不依赖第三方包，不需要 TypeScript 或 pnpm。

## 界面预览

> 以下截图由仓库自带的预览 harness 生成：真实的 `client.js` 与 Host 服务、仓库自带的 mock `gh` 数据、无头 Edge 渲染。它们**不是** DSH 桌面窗口的截图，也不是真实 GitHub 数据；预览 harness 使用近似的主题变量，实际字体与颜色以你的 DSH 主题为准。

![工作台总览：统计卡、待办条与工作区列表](docs/screenshots/dash-overview.png)

![Pull Request 详情：概览、文件与检查](docs/screenshots/dash-pr-modal.png)

![会话右侧栏 GitHub 标签页：仓库卡、分支、最近提交](docs/screenshots/right-git.png)

![Actions Run 详情与失败日志提取](docs/screenshots/right-run-log.png)

![操作记录（本地审计日志）](docs/screenshots/dash-audit-detail.png)

![深色主题下的工作台](docs/screenshots/dash-dark.png)

## 环境要求

| 依赖 | 要求 |
| --- | --- |
| DSH | 已在 `0.3.0-rc.5` 的 `desktop` profile 测试；清单声明 `engines.dsh: ^0.3.0-rc.5`。其他版本尚未测试。 |
| Node.js | `>=22`（清单声明 `engines.node`）。正常使用 DSH 时以其自带运行时为准；仅从源码运行构建或测试时需要命令行 Node.js。 |
| Git | 命令行 `git` 可用（位于 `PATH`，或用 `gitPath` 指定）。 |
| GitHub CLI | `gh` 已安装并完成 `gh auth login`；`gh auth status` 正常。插件不读取或保存 Token。 |

访问权限由 `gh` 的登录态决定：读取仓库通常需要 `repo` scope，读取组织数据需要 `read:org`。工具返回缺少 scope 时，按提示执行 `gh auth refresh -h github.com -s <缺失的 scope>`。

## 安装

本插件以本地目录形式安装，未发布到 npm。GitHub 上的 `main` 分支已包含可直接加载的 `client.js`，无需在安装前构建。

1. 获取代码：

   ```bash
   git clone https://github.com/white-elephant-li/dsh-github-lite.git
   ```

   也可以在 GitHub 页面选择 **Code → Download ZIP** 并解压。请记住目录的绝对路径。

2. 安装到 DSH，任选一种方式：

   - **DSH 界面**：打开左侧栏 **Plugins（插件）** → **Add plugin（添加插件）** → 选择上一步的目录。
   - **Agent 工具**：在 DSH 会话中让 Agent 调用：

     ```text
     plugin_manager action="install_bundle" target="<插件目录的绝对路径>"
     ```

   `install_bundle` 会把该目录以 `link:` 方式加入当前 profile，并按 `cordis.patch.yml` 插入 Host 条目 `github-lite`（`plugin_manager` 中标识为 `include:github-lite`）。如果条目处于停用状态，请在 **Plugins** 页面启用 **GitHub 轻量工作台**（英文界面显示为 *GitHub lite workbench*）。

3. 打开 DSH 左侧栏的 **GitHub** 图标进入工作台。首次安装或重新构建后，如果入口没有出现，请刷新 DSH 页面，或在 **Plugins** 页面关闭再启用该条目。

`cordis.patch.yml` 插入的默认配置如下；所有字段见[配置](#配置)。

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

### 安装后自检

- **Plugins** 页面出现带分支图标的 **GitHub 轻量工作台** 条目；名称与描述来自 `locale/zh.json` 与 `locale/en.json`。
- 左侧栏出现 **GitHub** 图标，点击后打开工作台；`gh` 正常时能看到账号、仓库数和工作区。
- 在会话右侧栏的 **GitHub** 标签页里能选择本地仓库，并看到 Git、PR、Issues、Actions 等页签。
- 在 DSH 会话中输入 `/gh status`，可查看 `ghPath` 的解析结果、`gh` 版本与登录状态、工作区数量及待办计数；`/gh help` 显示命令帮助。

### 更新、停用与卸载

- **更新**：在插件目录执行 `git pull`，然后在 **Plugins** 页面关闭再启用该条目，或让 Agent 调用 `plugin_manager action="set_plugin" target="include:github-lite" enabled=true`。之后刷新 DSH 页面。更新只影响插件文件，不会改动你的工作区文件。
- **停用 / 卸载**：在 **Plugins** 页面关闭或移除该条目（对应 Host 条目 `include:github-lite`）。需要彻底清理时，可自行删除 `%DSH_HOME%\data\dsh-github-lite\`（`DSH_HOME` 默认是 `~/.dsh`）以及浏览器 `localStorage` 中以 `ghl:` 开头的键。

## 使用指南

### 左侧栏：GitHub 工作台

- **顶部**：GitHub 账号、仓库数、本地工作区数、待办 Issue 统计，以及待办条（指派给我、我创建的、我的开放 PR）。右上角依次是同步状态与刷新、使用指南、操作记录、设置。「使用指南」中包含快速上手、Agent 提示词、界面导览、工具速查和排障清单。
- **工作区**：列出 DSH 已注册工作区中发现的本地 Git 仓库：当前分支、是否有未提交改动、关联的 `owner/repo`。扫描达到预算上限时会如实显示「扫描不完整」。
- **仓库 / Pull Requests / Issues**：带搜索过滤的列表。点击列表项打开对应详情；PR 支持在「概览 / 文件 / 检查」之间切换，Run 支持展开 Job 与步骤。
- **组织**：列出你的组织，进入后可查看组织仓库与相关的 PR、Issue。
- **复制提示词**：PR 详情提供「复制审查提示词」，Issue 详情提供「复制跟进提示词」，Run 详情提供「复制修复提示词」。复制后粘贴到 DSH 对话框，即可让 Agent 调用对应工具继续处理。
- **Actions 失败日志**：只有主动点击「提取失败日志」才会读取失败日志；插件按失败锚点（如 `FAIL`、`error`、`AssertionError`、`##[error]`）裁剪上下文，找不到锚点时回退到日志末尾。还可以复制失败日志或修复提示词。

### 会话右侧栏：GitHub 标签页

- 页签：**Git / 未提交 / PR / Issues / Actions**。
- 当前工作区有多个本地仓库时，先选择仓库；选择结果按会话与工作区保存在浏览器中，也可随时在仓库卡的下拉里切换。
- **Git**：仓库卡（星数、描述、同步状态）、分支菜单、本地分支数、upstream、最新 Release、最近提交与「加载更多提交」。点击提交可看提交详情与文件列表，再点击文件查看该提交内的 Diff。
- **未提交**：显示每个文件的状态；点击文件查看工作区 Diff。未跟踪文件按全新增展示，二进制或超长内容会明确标注。
- **PR / Issues / Actions**：按状态筛选的列表；点击可打开与工作台相同的详情弹窗。
- 工作区有未提交改动时，分支切换会被拒绝；面板不会替你暂存、提交或丢弃改动。`readOnly` 仅约束 Agent 工具，不影响这里切换本地分支。

### 设置

工作台右上角「设置」包含以下分区：

| 分区 | 内容 |
| --- | --- |
| 数据同步 | 「实时快照（推荐）」「定时同步」「仅手动」三种策略；定时同步最小间隔为 5 分钟；可设置回到窗口时刷新。默认先显示本地快照，再在后台请求最新数据。 |
| 审核与权限 | `readOnly`、`approvalMode`、`auditEnabled`、`auditMaxMB`。 |
| 操作记录 | 打开本地操作记录。 |
| GitHub CLI | `ghPath`（`gh` 可执行文件路径），并显示当前解析到的 `gh` 可执行文件及来源（PATH、自动发现、配置路径或未找到）。 |
| 关于 | 插件版本与能力摘要。 |

在工作台修改的「数据同步」偏好保存在浏览器里，立即生效；通过设置保存的插件配置会写回 profile 并重新加载页面。

### 斜杠指令

| 命令 | 作用 |
| --- | --- |
| `/gh status` | 显示 `ghPath` 的解析结果、`gh` 版本、登录状态、GitHub 账号、工作区与待办计数。 |
| `/gh help` | 显示命令帮助与工具入口提示。 |

### 操作记录（本地审计日志）

每次 GitHub 写工具调用完成后，插件追加一条 JSONL 记录到 `%DSH_HOME%\data\dsh-github-lite\audit.jsonl`（`DSH_HOME` 默认是 `~/.dsh`）。界面中可按工作区（全部 / 当前）和风险（全部 / 仅高危）筛选、批量选择删除、清空、导出 JSON 或 Markdown，展开行可查看参数。默认按 4 MB 上限滚动（可配置 1–64 MB）。

## Agent 工具

### 工具一览

| 工具 | action | 说明 |
| --- | --- | --- |
| `github_pr` | `list` `view` `diff` `checks` `status` `create` `edit` `comment` `review` `merge` `ready` `revert` `update_branch` `checkout` | PR 全生命周期；`review` 支持 `comments:[{path,line,body}]` 行级评注（一次最多 50 条）。 |
| `github_issue` | `list` `view` `create` `edit` `comment` `close` `reopen` `develop` | Issue 流转；`develop` 从 Issue 创建并切换到本地开发分支。 |
| `github_run` | `list` `view` `log_failed` `rerun` `cancel` `trigger` `workflow_list` `workflow_view` | Actions 运行、Job / 步骤查看、失败日志提取、重跑、取消、触发与 workflow 查看。 |
| `github_repo` | `view` `readme` `read_file` `read_dir` `search_code` `search_repos` `search_issues` `search_prs` `list_local` | 仓库元数据、免克隆读取远端文件与目录、全局搜索、列出本地仓库。 |
| `github_release` | `list` `view` `create` `upload` `download` `delete` | Release 与资产管理；`download` 默认保存到插件数据目录的 `downloads/`，可传 `dir`。 |
| `github_label` | `list` `create` `edit` `delete` `clone` | 标签管理；`clone` 从一个仓库复制标签到另一个仓库。 |
| `github_secret` | `list` `get` `set` `delete` | Actions Secret / Variable（`kind` 选择 `secret` 或 `variable`）。`set` 的 Secret 值通过 `gh` 标准输入传入，不出现在命令行参数中。 |
| `github_status` | `view` | 当前账号的待办汇总：指派给我的 Issue、等待我审查的 PR、我创建的开放 PR。 |
| `github_api` | `rest` `graphql` | 逃生门：经 `gh api` 调用任意 GitHub REST / GraphQL，覆盖工具表之外的长尾能力。 |
| `github_help` | `overview` `mapping` | 工具总览与「需求 → 工具」速查。 |

### 通用约定

- **仓库定位**：`repo` 使用 `owner/name`。不传 `repo` 时，插件从当前会话工作区的本地 Git 仓库 `origin` 推断；有多个本地仓库时，用 `local_repo` 或显式 `repo` 指定。
- **输出保护**：工具输出默认限制为 24,000 字符（`maxOutputChars`），子进程默认 30 秒超时（`defaultTimeoutMs`）；超长内容会截断并标记。
- **只读模式**：`readOnly: true` 时，`github_api` 不注册，其他工具的写 action 从枚举中移除，无法通过工具执行 GitHub 写操作。面板的分支切换属于本地 Git 操作，不受此开关约束。
- **失败日志**：`github_run(action:"log_failed")` 只提取失败片段，不把整份日志塞进上下文；找不到失败锚点时回退到日志末尾。
- **逃生门**：`github_api` 不做逐字段校验；它是只读模式之外唯一覆盖长尾 API 的入口。

## 配置

### 宿主配置项

配置写在 profile 的插件行（`github-lite` 的 `config`）中。下列键可直接在工作台「设置」中修改：`ghPath`、`readOnly`、`approvalMode`、`auditEnabled`、`auditMaxMB`；其余键通过 profile 中该插件行的 `config` 修改。

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `ghPath` | `"gh"` | `gh` 可执行文件路径。默认 `gh`（裸名）会先在运行 DSH 的进程 PATH 中查找，找不到时再查常见安装位置；填带目录分隔符的路径则原样使用。解析结果可在 **设置 → GitHub CLI** 与 `/gh status` 查看，详见[排障](#已安装并登录-gh但面板仍显示未连接)。 |
| `gitPath` | `"git"` | `git` 可执行文件路径。 |
| `defaultTimeoutMs` | `30000` | `gh` / `git` 子进程默认超时（毫秒）。 |
| `maxOutputChars` | `24000` | 工具输出的字符上限。 |
| `defaultListLimit` | `20` | 列表类工具的默认条数（1–100）。 |
| `cacheTtlMs` | `15000` | Host 侧 GitHub 数据的内存缓存 TTL（毫秒）。 |
| `readOnly` | `false` | 只读模式：不注册 `github_api`，并从其余工具枚举中移除全部写 action。只约束 Agent 工具。 |
| `approvalMode` | `"high"` | 宿主审批策略：`high` 仅高危写操作请求审批；`all` 所有写操作都请求审批；`off` 不发起宿主审批（高危操作的 `confirm:true` 要求仍生效）。 |
| `auditEnabled` | `true` | 是否把写工具调用记录到本地操作记录。 |
| `auditMaxMB` | `4` | 操作记录文件的大小上限（1–64 MB），超出后滚动保留较新的记录。 |
| `proxyUrl` | `""` | 传给 `gh` 子进程的代理地址；留空时回退到环境变量 `HTTPS_PROXY` / `HTTP_PROXY`。 |
| `dataDir` | `""` | 插件数据目录（操作记录、Release 下载）。留空时为 `%DSH_HOME%/data/dsh-github-lite`（`DSH_HOME` 默认为 `~/.dsh`）。 |

### 浏览器本地数据

以下内容只保存在当前浏览器（`localStorage`），不会上传：

| 键 | 内容 |
| --- | --- |
| `ghl:sync:v1` | 数据同步偏好（模式、定时间隔、回到窗口是否刷新）。 |
| `ghl:snap:v1:*` | 面板与右侧栏的 GitHub 数据快照，用于秒开；过期后会重新请求。 |
| `ghl:repo:<sessionId>:<cwd>` | 会话右侧栏当前选择的本地仓库。 |

## 安全与权限

- **凭据**：登录态完全由 GitHub CLI 管理（Keyring 或你选择的 `gh` 存储方式）。插件不读取、不复制、不保存 Token；每次操作都是一次 `gh` 子进程调用。子进程禁用交互提示，并带超时与输出上限。
- **界面只读**：工作台与右侧栏没有 GitHub 写按钮。面板对本地 Git 的唯一写入是切换分支；工作区不干净时，前端与后端都会拒绝。
- **Web 接口仅 DSH 所有者可用**：面板通过 `POST /api/github-lite` 调用 Host；接口只接受 DSH 的所有者（与 GitHub 仓库 owner 无关）。未认证或非所有者会被拒绝（401 / 403 / 503）。
- **工作区边界**：只允许访问 DSH 已注册工作区内的目录；未注册目录会被拒绝（`forbidden-workspace`）。
- **写操作只有 Agent 工具**：GitHub 写操作只能通过 `github_*` 工具发起。宿主审批根据 `approvalMode` 对写操作发起审批，被拒绝时返回 `APPROVAL_REJECTED` 且不执行。
- **高危操作**：`github_pr` 的 `merge`、`revert`、`checkout(force)`，`github_issue` 的 `close`，`github_release` / `github_label` / `github_secret` 的 `delete`，以及 `github_api` 的 `DELETE`。这些操作在 `approvalMode: high` 下会请求审批；未经过宿主审批时必须显式传 `confirm: true`（Agent 应先向用户说明并取得同意）。
- **操作记录**：只记录写工具调用，不记录读操作；包含工具、action、参数、仓库、工作区、风险、审批决定、结果与错误摘要。
  - `github_secret(action:"set")` 的 `value` 在写入日志前替换为 `***`，不记录 Secret 值。
  - `github_api` 的调用参数（包括 `body`，截断到 4000 字符）会原样记录，使用逃生门时不要通过它传递 Token 等敏感信息。
  - 日志只保存在本地；面板的删除与清空只影响这份本地日志。
- **无遥测**：插件不向任何第三方服务发送使用数据；网络访问只发生在 `gh` 子进程与你配置的代理中。

## 排障

### 已安装并登录 gh，但面板仍显示「未连接」

**现象**：在终端里 `gh auth status` 正常，但工作台顶部的同步状态显示「未连接」、账号为空；右栏的 PR / Issues / Actions 区域提示未检测到 GitHub CLI。

**原因**：从图形界面启动的 DSH Host 进程继承的是启动时的环境变量。即使安装程序已经把 GitHub CLI 写入系统 PATH，正在运行的 Host 进程也未必看得到它；此时 `gh` 在终端可用，插件直接执行 `gh` 却会失败（`ENOENT`），被归类为 `gh-missing`。这是测试机测试中确认过的问题。

**处理**：

1. 保持默认 `ghPath: "gh"` 并刷新面板即可：插件会先查 Host 进程的 PATH，再查常见安装位置（Windows 的 `C:\Program Files\GitHub CLI\gh.exe`、`Program Files (x86)`、WinGet、Scoop、Chocolatey 等；macOS / Linux 的 Homebrew、`/usr/local/bin`、`/usr/bin` 等）。无需仅仅为了让插件识别 `gh` 而重启 DSH。
2. 打开 **设置 → GitHub CLI**，确认「当前解析到」显示的是 `gh` 的真实路径及来源（例如 `C:\Program Files\GitHub CLI\gh.exe`，自动发现）。若显示「未找到 gh」，把 `gh.exe`（或 `gh`）的绝对路径填入「gh 可执行文件路径」并保存；保存后页面会重新加载。
3. 在会话中输入 `/gh status`：第一行会显示 `ghPath` 的实际解析路径与来源，随后是 `gh --version`、`gh auth status` 的摘要、账号与工作区。若这里显示登录失败，请先在终端执行 `gh auth login`，再点击面板的重试。
4. 若仍不可用，请核对 DSH 进程运行的用户与完成 `gh auth login` 的用户是否一致（凭据通常保存在该用户的 Keyring 中）。

### 其他常见问题

| 现象 | 处理 |
| --- | --- |
| 面板提示「未检测到 GitHub CLI（gh）」且设置中显示未找到 | 确认 GitHub CLI 已安装，或直接在 **设置 → GitHub CLI** 填写可执行文件绝对路径并保存。本地 Git 信息不受影响。 |
| 提示「GitHub CLI 尚未登录（或登录已失效）」 | 在终端执行 `gh auth login`，完成后点击面板的重试。 |
| 提示缺少 scope | 按错误提示执行 `gh auth refresh -h github.com -s <缺失的 scope>`，然后重试。 |
| 提示网络错误或速率限制 | 检查网络 / `proxyUrl` 配置；速率限制触发后稍后重试。本地 Git 功能仍可用。 |
| 切换分支被拒绝 | 工作区存在未提交改动。先自行提交或暂存（`git stash`），再切换；强制检出属于高危 Agent 操作，需审批。 |
| 工作区标记「扫描不完整」 | 工作区目录或仓库数量超过扫描预算，仅展示已发现的部分；可减少工作区内的目录数量后再刷新。 |
| 刷新后短暂看到旧状态 | 「实时快照」与「定时同步」模式下会先显示本地快照，随后在后台刷新；「仅手动」模式需点击刷新按钮。 |
| 打开的面板看不到最新改动 | 关闭再启用 **Plugins** 中的条目（或让 Agent 调用 `plugin_manager action="set_plugin" target="include:github-lite" enabled=true`），然后刷新 DSH 页面。 |

## 开发

### 构建与测试

```powershell
node scripts/build-client.mjs   # 由 client/ 生成 client.js（零依赖）
node test/run.mjs               # Host 测试（mock gh + 临时 Git 仓库）
node test/client-sim.mjs        # 客户端 bundle 模拟：注册、apply、样式注入
npm test                        # 依次运行上面两个测试脚本
```

修改 `client/` 后必须重建并提交 `client.js`；DSH 加载的是构建产物，而不是 `client/` 源码。

### 预览 harness（仅开发用）

`test/preview/` 可以在没有启动 DSH 的情况下渲染界面并执行点击回归。它使用仓库里的 mock `gh` 与真实 Host 服务，**不参与插件运行**，也不会被安装到 DSH。

1. 准备 DSH 自带的 React 运行时：

   ```powershell
   $env:ELECTRON_RUN_AS_NODE = "1"
   & "<DSH 安装目录>/DeepSeek Harness.exe" test/preview/prep.mjs
   ```

   `prep.mjs` 会把 DSH 自带 `@deepseek-ai/dsh-client-ui-react` 的浏览器 chunk 复制到 `test/.tmp-preview/react/`。DSH 安装路径与默认值不同时，用环境变量 `DSH_APP_ASAR` 指向 `resources/app.asar`。

2. 启动预览服务器：`node test/preview/server.mjs`，默认监听 `http://127.0.0.1:54799/`。

3. 运行截图与交互回归：`node test/preview/shot.mjs`（可加场景名子串只跑部分场景，例如 `node test/preview/shot.mjs dash-pr`）。结果写入 `test/.tmp-preview/shots/`。截图默认使用 Edge，可通过环境变量 `GHL_EDGE` 指定浏览器可执行文件。`test/.tmp-preview/` 已被 `.gitignore` 忽略。

## 目录结构

```text
dsh-github-lite/
├─ README.md                    项目说明（本文件）
├─ LICENSE                      MIT 许可证
├─ package.json                 DSH bundle 清单：入口、客户端、图标、locale、文件列表、engines
├─ cordis.patch.yml             bundle 补丁：插入 github-lite 条目与默认配置
├─ icon.svg                     插件图标（36×36，原创分支图）
├─ client.js                    浏览器端构建产物（单文件，已包含内联样式）
├─ index.js                     Host 入口：配置、工具注册、审批闸门、审计钩子、Web API、/gh 指令
├─ lib/
│  ├─ gh.js                     gh 子进程执行、错误分类、可执行文件解析
│  ├─ git.js                    本地 Git：状态、分支、提交、Diff、仓库发现
│  ├─ github.js                 GithubLite 服务：概览、仓库、PR、Issue、Run、搜索、组织等数据
│  ├─ tools.js                  工具定义、action 分发、风险分类、只读裁剪
│  ├─ routes.js                 面板 API（/api/github-lite）的 op 分发与配置读写
│  └─ audit.js                  本地操作记录（JSONL）
├─ client/                      浏览器端源码（构建时按文件名顺序拼接）
│  ├─ 00-core.js                API 封装、缓存与自动刷新、格式化、图标
│  ├─ 10-ui.js                  基础组件、Markdown 安全渲染、Diff、引导与错误态
│  ├─ 20-modals-detail.js       PR / Issue / Run / Commit / FileDiff 详情弹窗
│  ├─ 25-modals-system.js       设置、使用指南、操作记录
│  ├─ 30-dashboard.js           左侧栏工作台与各标签页
│  ├─ 40-rightbar.js            会话右侧栏 GitHub 标签页
│  ├─ 90-register.js            槽位注册（左侧入口、主面板、右栏标签页与插槽）
│  └─ styles.css                样式（仅使用 DSH 主题变量）
├─ locale/
│  ├─ zh.json                   中文条目名称、描述与详情页
│  └─ en.json                   英文条目名称、描述与详情页
├─ docs/
│  ├─ DETAIL.zh.md              中文插件详情页（DSH 单图格式）
│  ├─ DETAIL.md                 英文插件详情页（DSH 单图格式）
│  ├─ preview.svg               详情页配图（640×300，自包含矢量图，无文字）
│  └─ screenshots/              README 使用的界面截图（预览 harness 生成，mock 数据）
├─ scripts/build-client.mjs     零依赖构建：拼接 JS、内联 CSS、语法检查
├─ test/
│  ├─ run.mjs                   Host 测试（mock gh + 临时 Git 仓库）
│  ├─ client-sim.mjs            客户端 bundle 模拟测试
│  ├─ mock-gh.mjs / .cmd / .sh  mock GitHub CLI
│  └─ preview/                  仅开发用的预览 harness（prep / server / shot / harness 页面）
└─ .gitignore
```

`docs/DETAIL.md` 与 `docs/DETAIL.zh.md` 按 DSH 的详情页格式只包含一行配图；完整的使用、安装、配置与验证说明集中在 README。

## 验证

以下记录来自**测试机**（Windows；DSH `0.3.0-rc.5`，`desktop` profile）。除特别注明外，GitHub 数据来自仓库自带的 mock `gh`，不访问真实 GitHub。

| 检查 | 结果 |
| --- | --- |
| Host 自动化：`node test/run.mjs` | **21 / 21 通过**。覆盖 gh 执行与可执行文件解析、概览、仓库、PR / Issue / Run 详情、失败日志、本地提交与 Diff、分支切换、搜索、操作记录、工具注册、审批、只读模式、Secret 输入、`/gh status` 等。 |
| 客户端模拟：`node test/client-sim.mjs` | **通过**。验证模块注册、工厂与 `apply`、四处槽位注册、样式注入，以及 CSS 不含硬编码颜色。 |
| 界面回归：`node test/preview/shot.mjs` | **32 / 32 场景通过**。无头 Edge 渲染真实 `client.js`，数据源为真实 Host 服务 + mock `gh`；覆盖工作台五个标签页、PR / Issue / Run / Commit / FileDiff、设置（含 GitHub CLI 解析路径）、使用指南、操作记录、右侧栏五个页签、分支菜单、仓库选择、深色主题、760 px 窄屏及加载 / 错误状态。唯一的控制台信息是 harness 未提供 favicon 的 404。 |
| DSH 桌面端安装 | 以本地目录链接安装并启用，`application: applied`；通过 DSH 调试接口确认 10 个 `github_*` 工具已注册，客户端槽位 `github-lite` 处于 active；重新启用条目后槽位仍为 active。 |
| 真实 `gh` 只读冒烟（测试机） | 测试机安装 `gh 2.108.0` 并已登录。在 PATH 不含 GitHub CLI 的 Host 进程环境中，默认 `ghPath: "gh"` 自动解析到实际安装位置；用真实 `gh` 读取账号与总览成功（22 个仓库，0 warnings，`authError: null`）。 |
| 未完成的验证 | 没有对真实 DSH 桌面窗口做截图或人工点按：README 中的截图来自预览 harness。真实 GitHub 只做了上述只读账号 / 概览冒烟，没有对真实 GitHub 执行写操作，也没有对 PR / Issue / Run 详情、Release 下载等做真实数据端到端验证。其他 DSH 版本与操作系统未测试。 |

## 已知限制

- **真实 GitHub 覆盖有限**：真实 `gh` 只验证了登录态下的只读账号与总览；PR / Issue / Run 的详情与写操作、Release 上传 / 下载、Secret 写入等主要依赖 mock 测试。首次在真实仓库使用写操作前，请先在测试仓库确认流程，并留意审批提示。
- **只测试了一种 DSH 环境**：Windows 上的 DSH `0.3.0-rc.5`、`desktop` profile。其他版本、profile 或操作系统的导出、菜单标签或样式可能存在差异。
- **界面未经真实窗口目视**：截图来自预览 harness；主题变量为近似值。实际字体、行距与颜色以 DSH 主题为准。
- **`github_api` 不做逐字段校验**：它按给定方法、路径、参数调用 `gh api`；错误由 GitHub 返回。使用前请自行核对参数，不要在参数中放入 Token。
- **截断与预算**：超长工具输出、超大 Diff 与超大日志会被截断；工作区仓库扫描有上限，超出时显示「扫描不完整」。
- **未实现的能力**：参考 `dsh-github-flow` 的任务级原语、审查规则与严重度规范化、`.git` 文件监听、自更新、多语言界面、遥测、附件下载等未包含在本插件中。长尾 API 可用 `github_api` 访问。
- **本地 Git 与远端仓库的关联**：工作区仓库需要有一个 GitHub 的 `origin`（或手动指定仓库）才会显示远端 PR / Issue / Actions；否则右侧栏只显示本地 Git 信息。

## 与 dsh-github-flow 的范围对比

| 维度 | dsh-github-flow | dsh-github-lite |
| --- | --- | --- |
| 定位 | 覆盖 19 个领域、107 个 action 的全能 GitHub 工作台 | 核心流程优先的轻量工作台：10 个工具、59 个 action，另有 `github_api` 逃生门 |
| 源码与构建 | TypeScript、tsdown、pnpm-lock、npm 依赖 | 纯 ESM JavaScript、零 npm 运行时依赖、单脚本构建 |
| 客户端产物 | 约 551,000 字符的 `lib/client.js` | 约 259 KB 的 `client.js`（含内联 CSS） |
| 工作台 | 全景驾驶舱 | 统计卡、待办条、五个标签页、搜索、组织下钻、详情弹窗 |
| 会话右侧栏 | 有；带 `.git` 文件监听 | 有五个页签；用快照 + 焦点 / 定时 / 手动刷新替代文件监听 |
| PR / Issue / Run | 完整流程；带任务原语、规则与行级评注折叠 | PR 全生命周期、Issue 流程、Run 与失败日志、行级评注（≤50 条）；不含任务原语与规则引擎 |
| 长尾领域 | 规则集、缓存、Gist、Discussion、Projects、Codespace 等独立工具 | 通过 `github_api` 的 REST / GraphQL 访问 |
| 审批、只读、操作记录 | 有 | 有；`approvalMode: high / all / off`、`readOnly`、本地 JSONL 记录与导出 |
| 自更新 / 多语言 / 遥测 | 有 | 不包含；更新方式为 `git pull` 后重新启用条目 |
| 测试 | 自带测试套件 | 21 项 Host 测试 + 客户端模拟 + 32 个预览场景 |

**取舍理由**：长尾领域低频且 API 变动大，独立工具会扩大 Agent 上下文和维护面，因此用 `github_api` 覆盖；常驻文件监听、自更新、多语言与遥测增加资源或维护成本，本插件优先保留核心流程与可预测的行为。

## 许可

本项目以 [MIT License](LICENSE) 发布。`dsh-github-flow` 仅作为功能与体验的参考对象，本实现未复制其代码。
