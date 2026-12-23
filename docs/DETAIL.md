# dsh-github-lite · UI tour

> All images come from the repository's **dev preview harness**: the real `client.js` rendered by headless Edge, fed by the real
> `GithubLite` service with the bundled mock `gh`. The harness uses DSH's bundled React 19 and stand-in `--dsw-alias-*` theme tokens,
> so typography/colors in the live DSH window may differ slightly. For install steps, configuration, and the comparison with
> `dsh-github-flow`, see [README](../README.md). Chinese version: [DETAIL.zh.md](DETAIL.zh.md).

## Dashboard

![Dashboard](screenshots/dash-overview.png)

Account / repos / workspaces / todo cards and a todo strip; tabs for Workspaces, Repos, Pull Requests, Issues and Organizations;
a filter box; sync status + refresh / guide / audit / settings in the header.

![Organization drill-down](screenshots/dash-org-detail.png)

Organizations → warehouses cards plus the org's pull requests and issues.

## Pull request modal

![PR modal](screenshots/dash-pr-modal.png)

Overview (Markdown description, linked issues, discussion & reviews), Files and Checks tabs; a copy button for an Agent review prompt.

## Settings

![Settings](screenshots/dash-settings.png)

Data sync (SWR snapshots / scheduled / manual), review & permissions, audit link, GitHub CLI paths, about.

## Audit log

![Audit log](screenshots/dash-audit-detail.png)

Write-tool calls only; filter by workspace / high risk; select & delete; clear; export JSON or Markdown; expand raw args
(secret values from `github_secret set` are stored as `***`).

## Dark theme

![Dark theme](screenshots/dash-dark.png)

Everything derives from DSH theme tokens; no hard-coded colors in plugin CSS.

## Session right sidebar

![Repo chooser](screenshots/right-choose.png)
![Git tab](screenshots/right-git.png)
![Uncommitted changes](screenshots/right-changes.png)
![PR list](screenshots/right-prs.png)
![PR modal](screenshots/right-pr-modal.png)
![Actions](screenshots/right-actions.png)
![Failed log extraction](screenshots/right-run-log.png)

Five tabs (Git, Uncommitted, PRs, Issues, Actions); the repo chooser appears when the workspace has several local repositories;
a branch menu that refuses to switch on a dirty worktree; commit list with file-level diffs; Runs expand jobs/steps and fetch
failure-anchored logs only on demand.

## How the preview harness works

1. `test/preview/prep.mjs` copies React 19 chunks from the local DSH install into `test/.tmp-preview/react/` (once).
2. `test/preview/server.mjs` serves the harness page, `client.js` and the React chunks, and answers `POST /api/github-lite`
   through the real `GithubLite` service configured with `test/mock-gh.cmd`.
3. `test/preview/harness.js` emulates `window.__ModuleLoader__.load`, invokes the plugin's `factory` and `apply(ctx)` with a fake
   Cordis context, then renders the registered `main` / `sidebar.right.pane.tab` component with `ReactDOM.createRoot`.
4. `test/preview/shot.mjs` drives headless Edge over raw CDP: navigate, wait, click, screenshot, collect console errors.
   32 scenarios cover both surfaces, modals, dark theme and a narrow viewport.

The harness is dev-only; it is not loaded by DSH and `test/.tmp-preview/` is git-ignored.
