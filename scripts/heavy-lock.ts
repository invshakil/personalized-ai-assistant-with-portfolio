import path from "node:path";

import { heavyRunDir, isAlive, LOCK_FILE, releaseLock, tryLock } from "./heavy-run-rule";
import type { LockHolder } from "./heavy-run-rule";
import { sleep } from "./processes";

const WAIT_MS = 30_000;

/**
 * Waits for the one heavy-run lock shared by every project of this user's, checking every 30 seconds, then takes it.
 * Returns what releases it.
 */
export async function acquireHeavyLock(
  repo: string,
  log: (line: string) => void
): Promise<() => void> {
  const file = path.join(heavyRunDir(), LOCK_FILE);
  const me: LockHolder = { pid: process.pid, repo, since: new Date().toISOString() };

  for (;;) {
    const attempt = tryLock(file, me, isAlive);

    if (attempt.status === "taken") {
      return () => releaseLock(file, me);
    }

    if (attempt.status === "busy") {
      const who = attempt.holder
        ? `PID ${attempt.holder.pid} (${attempt.holder.repo})`
        : "another run";

      log(`heavy-run: ${who} has ${file}. Checking again in 30 s.`);
      await sleep(WAIT_MS);
    }
  }
}
