# sshakil.com: Claude Code

Follow [AGENTS.md](AGENTS.md). It holds every rule shared with Codex, and this line loads it:

@AGENTS.md

This file only adds what is specific to Claude Code.

## Commands

| Command                                        | What it does                                                     |
| ---------------------------------------------- | ---------------------------------------------------------------- |
| `yarn install --frozen-lockfile`               | Install exactly what `yarn.lock` says                            |
| `yarn dev`                                     | Local server on port 3000: Shakil's port                         |
| `yarn heavy-run yarn build`                    | Production build                                                 |
| `yarn heavy-run yarn start -p 3100`            | Production server on the agents' port                            |
| `yarn lint`                                    | ESLint over `src/`                                               |
| `yarn typecheck`                               | `tsc --noEmit`                                                   |
| `yarn format:check` / `yarn format`            | Prettier: check, or write                                        |
| `yarn heavy-run yarn test`                     | Every `node:test` suite, one file at a time, on the local DB     |
| `yarn check:no-js` / `yarn check:docs-entries` | The TypeScript rule and the one-entry-one-file rule              |
| `yarn audit:high`                              | Fails on high or critical production advisories                  |
| `yarn cleanup:local`                           | Stops what this repo's `heavy-run` runs started                  |
| `yarn worktree:cleanup --dry-run`              | Lists merged worktrees it would remove                           |
| `yarn clean` / `yarn clean:all`                | Removes build output; `clean:all` also reinstalls `node_modules` |
| `yarn eval:categorize`                         | The AI categorisation eval. Calls the real API, so it costs      |

Never leave a server running between steps: see [Local heavy work](AGENTS.md#local-heavy-work). Background Bash commands count.

## Review and audit

Each runs in a fresh session, not the one that wrote the code. Their reports go to `../reviews/personalized-ai-assistant-portfolio/`, outside the repo, and neither changes code. The `/review` and `/audit` commands for this repo arrive in a later PR: see [docs/STATUS.md](docs/STATUS.md#standards-rollout).

## The RTK hook

Shakil's shell hook rewrites commands such as `git log` and `grep` to `rtk …`, which shortens their output. When the output looks cut or reformatted, run the command as `rtk proxy <command>`.

`yarn prisma db push` doesn't work through the hook. Apply SQL with `rtk proxy yarn prisma db execute`.
