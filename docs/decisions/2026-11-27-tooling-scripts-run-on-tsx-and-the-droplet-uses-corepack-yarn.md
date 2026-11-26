# Tooling scripts run on tsx, and the droplet uses corepack yarn (#20)

**The scripts ported from CT Admin run through `tsx`, their tests run on `node:test`, and the deploy calls Yarn as `corepack yarn`** (Claude, 27 Nov 2026, in the tooling PR).

- **Why tsx and `node:test`:** both are already here. CT Admin runs the same scripts with `jiti` and tests them with Vitest; adding either only for the scripts would break the "check an installed package first" rule. `jiti` is a dev dependency only because ESLint needs it to load `eslint.config.ts`.
- **Why `corepack yarn`:** the deploy user has no sudo, so it can't install Yarn globally or run `corepack enable`. `corepack yarn` needs neither: corepack ships with Node 22 and downloads the Yarn version named in `packageManager` to the user's cache.
- **The heavy-run lock is CT Admin's:** `heavy-run.lock` in `$TMPDIR`, with the same content, so a build here waits for a build there and the other way round.
- **`yarn.lock` was made from the installed npm tree** (`yarn import`), so every package stayed on the version `package-lock.json` had. The npm `overrides` entry for `postcss` became the Yarn `resolutions` entry `next/postcss`.
- **lint-staged stays on 16:** 17 needs Node 22.22 or newer, and the droplet's exact Node 22 version isn't pinned.
- **Not ported:** CT Admin's `serve:fresh` and `walk`, which are for its Playwright suite and its port 3000 server.
