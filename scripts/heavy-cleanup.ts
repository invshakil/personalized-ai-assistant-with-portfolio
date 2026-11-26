import fs from "node:fs";
import path from "node:path";

import {
  breakStaleLock,
  heavyRunDir,
  isAlive,
  LOCK_FILE,
  liveRun,
  readLockHolder,
  readRunRecords,
  runsDir,
  stillRunning,
} from "./heavy-run-rule";
import { listProcesses, stopRecorded } from "./processes";

/**
 * Stops exactly what this repo's `yarn heavy-run` runs started, from their records: the commands, everything they
 * started, and heavy-run itself if it's still there. Nothing else: not a server you started, such as `yarn dev` on
 * port 3000, not other projects, not the editor. Then removes this repo's lock, if a stopped run left it.
 */
export async function cleanupLocal(repo: string, log: (line: string) => void): Promise<number> {
  const records = readRunRecords(runsDir(repo));
  let stopped = 0;
  const survivors: string[] = [];

  for (const { file, record } of records) {
    // What's proven to be the run's: recorded processes with the same start time, what they started since, and its
    // group only while one of them is still in it. Never the group number alone, which may now be anyone's.
    const table = listProcesses();
    const done = await stopRecorded([...liveRun(record, table), record.runner]);

    if (done.length > 0) {
      log(`Stopped ${done.length} process(es) from: ${record.command}`);
    }

    stopped += done.length;

    const left = stillRunning(done, listProcesses());

    if (left.length > 0) {
      survivors.push(...left.map(({ pid }) => `${pid} (${record.command})`));
    } else {
      fs.rmSync(file, { force: true });
    }
  }

  const lock = path.join(heavyRunDir(), LOCK_FILE);
  const holder = readLockHolder(lock);

  // As heavy-run removes a stale lock, so a run that takes it meanwhile keeps it.
  if (
    holder &&
    holder.repo === repo &&
    !isAlive(holder.pid) &&
    breakStaleLock(lock, holder, isAlive)
  ) {
    log(`Removed ${lock}, left by a stopped run of this repo's.`);
  }

  if (stopped === 0) {
    log("Nothing of this repo's heavy runs was running.");
  }

  if (survivors.length > 0) {
    log(`Still running, couldn't be stopped: ${survivors.join(", ")}`);

    return 1;
  }

  log("Local cleanup: done.");

  return 0;
}
