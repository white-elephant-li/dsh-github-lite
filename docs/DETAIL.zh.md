# dsh-github-lite · 界面与功能图解

> 本页图片全部来自仓库内的**开发预览 harness**：真实 `client.js` 在无头 Edge 中渲染，数据来自真实 `GithubLite` 服务 + 仓库自带 mock `gh`。
> 预览 harness 使用了 DSH 自带的 React 19，以及模拟的 `--dsw-alias-*` 主题变量；实机窗口的字体/色值以 DSH 当前主题为准。
> 完整说明、安装步骤与参考插件对比见 [README](../README.md)。

## 1. 主面板 · 工作台总览

![工作台总览](screenshots/dash-overview.png)

- 顶部：账号 / 仓库数 / 本地工作区数 / 待办 Issue 四张卡；下方待办条（指派给我、我创建的、我的开放 PR）。
- Tab：`工作区` `仓库` `Pull Requests` `Issues` `组织`，右侧带搜索框。
- `工作区` 列出本地 Git 仓库、分支、是否有未提交改动、关联到的 `owner/repo`；超出扫描预算时显示「扫描不完整」。
- 头部右侧：同步状态（`已是最新` / `本地快照 · 刚刚` / `后台同步中…`）、刷新、使用指南、操作记录、设置。

## 2. 主面板 · 组织下钻

![组织详情](screenshots/dash-org-detail.png)

`组织` Tab → 点组织 → 组织内仓库卡片（星数、语言、更新时间）+ 组织内与我相关的 PR / Issue。

## 3. PR 详情

![PR 详情](screenshots/dash-pr-modal.png)

- 头部：标题、仓库与编号、作者、更新时间、打开/合并状态、分支流向、`+add −del`、文件数、标签。
- `概览`（描述 Markdown、关联 Issue、讨论与审查）、`文件`、`检查` 三个子页签。
- 底部：`让 Agent 审查这个 PR …` + **复制审查提示词**。

## 4. 设置

![设置](screenshots/dash-settings.png)

![设置 · GitHub CLI 与解析到的 gh 路径](screenshots/dash-settings-cli.png)

- `数据同步`：实时快照（SWR）/ 定时同步 / 仅手动；回到窗口自动刷新。
- `审核与权限`：审批模式、只读模式、审计开关与体积上限。
- `操作记录`：跳到审计视图。
- `GitHub CLI`：`ghPath`、`gitPath` 等宿主配置（保存后写 profile 并重载）；并显示**当前解析到的 gh 可执行文件及来源**（PATH / 自动发现 / 配置路径 / 未找到）。
- `关于`：版本与能力摘要。

## 5. 操作记录（审计）

![审计详情](screenshots/dash-audit-detail.png)

- 仅记录**写入类**工具调用（读操作不记录）。
- 可按 `全部工作区 / 当前工作区`、`全部 / 仅高危` 筛选；行内勾选后删除；右上清空、导出 JSON / Markdown。
- 展开行可看完整参数；`github_secret(action:"set")` 的 `value` 已脱敏为 `***`。

## 6. 深色主题

![深色主题](screenshots/dash-dark.png)

所有颜色来自 DSH 主题变量（`--dsw-alias-*`），深/浅色自动跟随宿主；插件样式中没有硬编码色值。

## 7. 会话右侧栏 · 仓库选择

![仓库选择](screenshots/right-choose.png)

当前工作区存在多个本地 Git 仓库时，右栏先让你选一个仓库（按会话 + 工作区记忆）；选完可随时在仓库卡的下拉里切换。

## 8. 会话右侧栏 · Git 页签

![Git 页签](screenshots/right-git.png)

- 仓库卡：`owner/repo`、星数、描述、分支、干净状态、PR/Issue/Actions 快捷数字、最新 Release。
- 本地仓库下拉、本地分支数、upstream、`v1.2.0 最新 Release`、最近提交与「加载更多」。
- 页签：`Git` `未提交` `PR` `Issues` `Actions`。

## 9. 会话右侧栏 · 未提交

![未提交](screenshots/right-changes.png)

文件状态徽标（修改 / 新增 / 未跟踪…）+ 点击文件看工作区 diff。多选、暂存、提交不在面板内做——这是给 Agent/终端的写操作。

## 10. 会话右侧栏 · PR 列表与详情

![右栏 PR 列表](screenshots/right-prs.png)

按 `全部 / Open / Merged / Closed` 过滤；卡片显示状态、编号、作者、时间、标签/评审信号。

![右栏 PR 详情](screenshots/right-pr-modal.png)

详情与主面板一致（同一套 PR 弹窗组件），底部同样可复制 Agent 提示词。

## 11. 会话右侧栏 · Actions 与失败日志

![Actions 列表](screenshots/right-actions.png)

![失败日志](screenshots/right-run-log.png)

Run 详情按 job 展开步骤（成功 / 失败 / 跳过 / 运行中）；只有点击「提取失败日志」才会执行 `gh run view --log-failed`，并按锚点截取失败片段（找不到锚点时回退到日志尾部），避免把整份日志塞进上下文。

## 12. 预览 harness 是怎么工作的（供维护者）

1. `test/preview/prep.mjs`：从本机 DSH 安装的 `@deepseek-ai/dsh-client-ui-react/lib` 复制 React 19 chunks 到 `test/.tmp-preview/react/`（这一步只做一次）。
2. `test/preview/server.mjs`：本地 HTTP 服务，托管 harness 页面、`client.js` 与 React chunks；`POST /api/github-lite` 用**真实的 `GithubLite` 服务**处理，`ghPath` 指向 `test/mock-gh.cmd`，工作区是 `D:\AI\workspace`。
3. `test/preview/harness.js`：模拟 DSH 的 `window.__ModuleLoader__.load`，取出插件的 `factory` 并用假的 Cordis `ctx` 调 `apply()`，把 `main` 或 `sidebar.right.pane.tab` 注册的组件用 `ReactDOM.createRoot` 渲染到独立页面。
4. `test/preview/shot.mjs`：无头 Edge + 原生 CDP：逐场景导航、等待数据、模拟点击、截图、收集控制台异常。32 个场景覆盖主/右栏、弹窗、深色、窄屏。

它不是插件运行时的一部分，也不会被 DSH 加载；`test/.tmp-preview/` 已被忽略。
