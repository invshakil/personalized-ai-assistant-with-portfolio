import { spawn } from "node:child_process";
import fs from "node:fs";

import { acquireHeavyLock } from "./heavy-lock";
import { mergeOwned, ownedBy, runsDir, writeRunRecord } from "./heavy-run-rule";
import type { RunRecord } from "./heavy-run-rule";
import { listProcesses, stopRecorded } from "./processes";

/**
 * Runs one heavy command (a build, a test run, a server) for an agent:
 *
 *   yarn heavy-run yarn build
 *   yarn heavy-run yarn test
 *
 * One at a time across this user's projects, at `nice -n 10`. The command runs in a process group of its own, and every
 * process it starts is recorded, so `yarn cleanup:local` stops exactly those, even if this run was abandoned. When the
 * command ends, anything it left running is stopped too.
 */
async function run(): Promise<number> {
  const command = process.argv.slice(2);

  if (command.length === 0) {
    console.error("Usage: yarn heavy-run <command> [args...]");

    return 2;
  }

  const repo = process.cwd();
  const dir = runsDir(repo);
  const self = listProcesses().find(({ pid }) => pid === process.pid);
  // Recorded before it waits for the lock, so `cleanup:local` can stop a run that hasn't started yet.
  let record: RunRecord = {
    runner: { pid: process.pid, started: self?.started ?? "" },
    group: 0,
    command: command.join(" "),
    repo,
    processes: [],
  };
  const file = writeRunRecord(dir, record);
  const release = await acquireHeavyLock(repo, (line) => console.log(line));
  const child = spawn("nice", ["-n", "10", ...command], {
    cwd: repo,
    stdio: "inherit",
    detached: true,
  });
  const group = child.pid ?? 0;

  record = { ...record, group };

  const snapshot = () => {
    // The command is heavy-run's own live child, so its PID and group are the run's.
    record = mergeOwned(record, group > 0 ? ownedBy([group], group, listProcesses()) : []);
    writeRunRecord(dir, record);
  };

  snapshot();

  const timer = setInterval(snapshot, 1_000);

  const forward = (signal: NodeJS.Signals) => {
    // Never group 0, which would mean this process's own group.
    if (group <= 0) {
      return;
    }

    try {
      process.kill(-group, signal);
    } catch {
      // The group has already ended.
    }
  };

  // Closing the terminal (SIGHUP) stops the run too, so it isn't left behind.
  process.on("SIGINT", () => forward("SIGINT"));
  process.on("SIGTERM", () => forward("SIGTERM"));
  process.on("SIGHUP", () => forward("SIGHUP"));
  console.log(`heavy-run: PID ${process.pid}, running: ${command.join(" ")}`);

  const exitCode = await new Promise<number>((resolve) => {
    child.on("error", (error) => {
      console.error(`heavy-run: couldn't start ${command[0]}: ${error.message}`);
      resolve(127);
    });
    child.on("exit", (code, signal) => resolve(code ?? (signal ? 1 : 0)));
  });

  clearInterval(timer);

  // Whatever the command left behind, such as a server it didn't stop.
  const left = await stopRecorded(record.processes);

  if (left.length > 0) {
    console.log(`heavy-run: stopped ${left.length} process(es) the command left running.`);
  }

  fs.rmSync(file, { force: true });
  release();

  return exitCode;
}

run().then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    console.error(`heavy-run: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
);
