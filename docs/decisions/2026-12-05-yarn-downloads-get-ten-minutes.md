# Yarn downloads get ten minutes, and the deploy retries the install

**`.yarnrc` sets `network-timeout 600000`, and the deploy runs `corepack yarn install` up to three times** (Claude, 5 Dec 2026, after the first Yarn deploy failed).

- **Why:** the deploy of #20 stopped at `yarn install` on the droplet with `ESOCKETTIMEDOUT` on `@mui/icons-material-9.1.0.tgz`. It was the droplet's first Yarn install, so nothing was cached, and Yarn 1 allows each download only 30 seconds. That package holds thousands of icons and took longer. npm allows far more, which is why the npm deploys never hit it. The migration, build and restart never ran, so the old build kept serving.
- **Why the retry too:** a timeout can still happen on a bad network day. Yarn caches each package that finished downloading, so a second attempt has less to fetch. The loop matches the one `git pull` already has.
- **Why in `.yarnrc`:** the setting then applies wherever Yarn runs in this repo: the droplet, CI and local installs, with no flag to forget.
- **Instead of:** `--network-timeout` on the deploy command only, which leaves CI and local installs on 30 seconds; or `--network-concurrency 1`, which makes every install slower to fix one large package.
