# Changelog

## 1.0.2 — 2026-12-30

- Updated `engines.dsh` to `^0.3.0-rc.5 || ^0.4.0-rc.2`, fixing the `incompatible-version` refusal on DSH `0.4.0-rc.2` (1.0.1 declared only `^0.3.0-rc.5`) while keeping DSH `0.3.0-rc.5` support.
- Adapted to the DSH `0.4.0-alpha.1` workspace model: `Workspace.path` was removed in favor of `defaultEnvironmentId` and `environments` records. Workspace discovery now reads `workspaceRegistry.environments.mainDirectory()` and supports workspaces with several directories; the legacy `Workspace.path` is kept as a fallback.
- Restored workspace listing in the workbench overview, registered-path checks, local repository discovery and session working-directory resolution. `resolveCwd()` now prefers the Session's `workingDirectory` and falls back to the workspace main directory.
- Added regression coverage for both workspace models (DSH 0.3 and 0.4), multi-directory workspaces and session directory resolution.
- Updated README, README.en.md and package metadata for the supported DSH versions; bumped the version to `1.0.2`.
- Relicensed this repository from MIT to the MIT + NO CLAUDE License (MITNC-1.0); copies and releases published before this change (v1.0.0 and v1.0.1) remain under MIT.

## 1.0.1 — 2026-12-23

- Added automatic GitHub CLI discovery when the DSH Host process PATH lacks `gh`, searching common install locations on Windows, macOS and Linux while keeping explicit `ghPath` values verbatim; Settings → GitHub CLI and `/gh status` show the resolved executable and its source.
- SWR resources now revalidate in the background on mount (manual-only mode still honors the snapshot TTL), removing stale "not connected" snapshots after reconnecting.
- Rewrote the README, added README.en.md with language links, the MIT LICENSE, DSH detail pages (`docs/DETAIL.md`, `docs/DETAIL.zh.md`), `docs/preview.svg`, locale updates, package metadata and `.gitignore` cleanup.

## 1.0.0 — 2026-12-23

- Initial public release: 10 GitHub Agent tools (59 actions), the DSH sidebar GitHub workbench, the session right-sidebar GitHub tab, approvals, read-only mode, local audit log, owner-only Web API, `/gh` command, mock-based host tests and a preview harness.
