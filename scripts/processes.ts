import { execFileSync } from "node:child_process";

import { parseProcessTable, stillRunning } from "./heavy-run-rule";
import type { ProcessInfo, RecordedProcess } from "./heavy-run-rule";

export function listProcesses(): ProcessInfo[] {
  const output = execFileSync("ps", ["-A", "-o", "pid=,ppid=,pgid=,stat=,lstart="], {
    encoding: "utf8",
    env: { ...process.env, LC_ALL: "C" },
    maxBuffer: 16 * 1024 * 1024,
  });

  return parseProcessTable(output);
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** This process and the ones that started it, such as the agent's shell: never stopped. */
function ownChain(table: readonly ProcessInfo[]): Set<number> {
  const chain = new Set<number>([1]);
  let pid: number | undefined = process.pid;

  while (pid && pid > 1 && !chain.has(pid)) {
    chain.add(pid);
    pid = table.find((entry) => entry.pid === pid)?.ppid;
  }

  return chain;
}

/**
 * Stops exactly the recorded processes still running: SIGTERM, then SIGKILL after `graceMs` for any left. A PID now used
 * by something else has another start time, so it's left alone. Returns what was stopped.
 */
export async function stopRecorded(
  recorded: readonly RecordedProcess[],
  graceMs = 3_000
): Promise<ProcessInfo[]> {
  const table = listProcesses();
  const keep = ownChain(table);
  const targets = stillRunning(recorded, table).filter(({ pid }) => !keep.has(pid));

  for (const { pid } of targets) {
    try {
      process.kill(pid, "SIGTERM");
    } catch {
      // Already gone.
    }
  }

  for (
    let waited = 0;
    waited < graceMs && stillRunning(targets, listProcesses()).length > 0;
    waited += 200
  ) {
    await sleep(200);
  }

  for (const { pid } of stillRunning(targets, listProcesses())) {
    try {
      process.kill(pid, "SIGKILL");
    } catch {
      // Already gone.
    }
  }

  return targets;
}
