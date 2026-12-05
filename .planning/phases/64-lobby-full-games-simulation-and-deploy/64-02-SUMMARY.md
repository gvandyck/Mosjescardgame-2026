---
phase: 64-lobby-full-games-simulation-and-deploy
plan: 02
requirements-completed: []
completed: 2026-10-26
---
# Phase 64 Plan 02: Deploy workflow and version Summary

One-liner: `deploy-obby2.yml` (push to obby-2.0 only, FTP to `/obbycardgame2/`, placeholder `firebase-config.js`, V4 exclude list plus hidden pages and repo-only files), `APP_VERSION` `2.0-A.1`, and vitest guards for both.

- Files: `.github/workflows/deploy-obby2.yml`, `tests/helpers/placeholderFirebaseConfig.js`, `src/version.js`, `tests/shell/app-version.test.ts`, `tests/shell/deploy-workflows.test.ts`. `deploy.yml` untouched (`git diff 38eb728` empty). Nothing pushed.
- Commits: aa04250 (workflow + placeholder constant), d26ef80 (version + guards).
- Tests: `tests/shell/` 18/18 (version format, trigger branches, server-dirs, no `FIREBASE_CONFIG` token, exactly the 3 FTP secrets, V4 + D-35 + repo-only excludes, no exclude hides index/game/main.js/styles, no cross-over). `npm test` 188 files, 2427 tests green; `node --check` ok on `src/version.js` and the helper. Guard mutation-checked 5 ways (branch, server-dir, FIREBASE_CONFIG comment, dropped exclude, `**/*.js` exclude): each failed, file restored.
- Deviations: (1) 2 commits (one per task) instead of the plan's single end commit, per the orchestrator's per-task rule. (2) The guard checks that the workflow contains the placeholder constant's text, not its name (the name contains the forbidden token `FIREBASE_CONFIG`). (3) Added a glob-based guard that no exclude hides a file the site loads (extra, not in plan).
- Requirements: SHELL-01/SHELL-02 left unchecked (complete only after the live deploy in 64-08).
- Known stubs: none. Threat flags: none new. `index.html` still links deck-builder/store/leaderboard, which the new exclude list 404s; the lobby plans remove those links.
- Self-Check: PASSED (5 files and 2 commits exist).
