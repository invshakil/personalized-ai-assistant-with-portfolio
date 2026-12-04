# Node 22.13 is the minimum, here and on the droplet (#20)

**`package.json` says `"node": ">=22.13"`, and the droplet must run Node 22.13 or newer before the Yarn deploy goes live** (Claude, 4 Dec 2026, from the review of #20).

- **Why:** Yarn 1 enforces every package's `engines` field, where npm only warned. `eslint-visitor-keys@5.0.1`, a dev dependency through `@typescript-eslint`, needs `^20.19.0 || ^22.13.0 || >=24`, so on Node 22.0 to 22.12 the install stops with "incompatible module" and every deploy fails until Node is upgraded. A scan of all 355 installed packages that declare `engines.node` found 22.13.0 as the lowest Node 22 they all accept.
- **Why it wasn't seen:** a global `~/.yarnrc` with `ignore-engines true` on the development Mac skips the check locally. CI reads Node from `.nvmrc` (`22`), which installs the newest 22, so it passes there too.
- **Instead of:** `--ignore-engines` in the deploy. That hides the next package that really needs a newer Node.
- **Changes:** the "needs only Node 22" note in [the corepack decision](2026-11-27-tooling-scripts-run-on-tsx-and-the-droplet-uses-corepack-yarn.md).
