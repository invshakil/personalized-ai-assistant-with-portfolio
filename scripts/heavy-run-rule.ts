import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/** One process, with its start time, so a PID the system has given to something new is never taken for ours. */
export interface ProcessInfo {
  pid: number;
  ppid: number;
  pgid: number;
  started: string;
}

export interface RecordedProcess {
  pid: number;
  started: string;
}

/** What one `yarn heavy-run` started: written while it runs, and read by `yarn cleanup:local`. */
export interface RunRecord {
  /** heavy-run itself. */
  runner: RecordedProcess;
  /** The process group heavy-run started the command in. */
  group: number;
  command: string;
  repo: string;
  /** Every process seen in the run: the command, everything it started, and its group, even after they leave it. */
  processes: RecordedProcess[];
}

export interface LockHolder {
  pid: number;
  repo: string;
  since: string;
}

export const LOCK_FILE = "heavy-run.lock";
/** A lock older than this is stale even if its PID is alive, since the system may have reused the PID. */
export const LOCK_MAX_AGE_MS = 3 * 60 * 60 * 1000;
/** A half-finished stale-lock removal older than this was abandoned. */
const BREAK_MAX_AGE_MS = 30_000;

/**
 * `ps -A -o pid=,ppid=,pgid=,stat=,lstart=`, run with LC_ALL=C. lstart is the rest of the line, such as
 * `Thu Nov 12 13:03:32 2026`. A zombie (stat `Z`) has already ended, so it's left out: it can't be stopped.
 */
export function parseProcessTable(output: string): ProcessInfo[] {
  return output.split("\n").flatMap((line) => {
    const match = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\S+)\s+(\S.*?)\s*$/.exec(line);

    return match?.[1] && match[2] && match[3] && match[4] && match[5] && !match[4].startsWith("Z")
      ? [
          {
            pid: Number(match[1]),
            ppid: Number(match[2]),
            pgid: Number(match[3]),
            started: match[5],
          },
        ]
      : [];
  });
}

/**
 * What a run owns: the given roots, anything in its process group, and everything they started. A command can start
 * a server in a group of its own, so both rules are needed. Pass only roots and a group known to be the
 * run's own: `heavy-run` passes its live command, and `cleanup:local` uses `liveRun`.
 */
export function ownedBy(
  roots: readonly number[],
  group: number | null,
  table: readonly ProcessInfo[]
): ProcessInfo[] {
  const owned = new Map<number, ProcessInfo>();
  const queue = table.filter(
    ({ pid, pgid }) => roots.includes(pid) || (group !== null && pgid === group)
  );

  while (queue.length > 0) {
    const next = queue.shift();

    if (next && !owned.has(next.pid)) {
      owned.set(next.pid, next);
      queue.push(...table.filter(({ ppid }) => ppid === next.pid));
    }
  }

  return [...owned.values()];
}

/** Adds newly seen processes to the record. A process stays recorded after it leaves the tree, such as an orphan. */
export function mergeOwned(record: RunRecord, owned: readonly ProcessInfo[]): RunRecord {
  const known = new Set(record.processes.map(({ pid, started }) => `${pid}|${started}`));
  const added = owned
    .filter(({ pid, started }) => !known.has(`${pid}|${started}`))
    .map(({ pid, started }) => ({ pid, started }));

  return added.length > 0 ? { ...record, processes: [...record.processes, ...added] } : record;
}

/** The recorded processes still running: the same PID with the same start time. */
export function stillRunning(
  recorded: readonly RecordedProcess[],
  table: readonly ProcessInfo[]
): ProcessInfo[] {
  const wanted = new Set(recorded.map(({ pid, started }) => `${pid}|${started}`));

  return table.filter(({ pid, started }) => wanted.has(`${pid}|${started}`));
}

/**
 * What of a recorded run is still running, for `cleanup:local`. Only processes proven to be the run's: recorded ones
 * with the same start time, and what they've started since. Its process group counts only while one of those is still
 * in it: a group number can't be reused while any member lives, so after that it may belong to anything, such as
 * Shakil's `yarn dev`.
 */
export function liveRun(record: RunRecord, table: readonly ProcessInfo[]): ProcessInfo[] {
  const confirmed = stillRunning(record.processes, table);
  const groupIsOurs = confirmed.some(({ pgid }) => pgid === record.group);

  return ownedBy(
    confirmed.map(({ pid }) => pid),
    groupIsOurs ? record.group : null,
    table
  );
}

/** Owned by this user, not a symbolic link, and nobody else can write to it. */
export function isPrivate(target: string, uid: number): boolean {
  try {
    const stat = fs.lstatSync(target);

    return !stat.isSymbolicLink() && stat.uid === uid && (stat.mode & 0o022) === 0;
  } catch {
    return false;
  }
}

/** A private folder of this user's, made if needed: refused if it's a link, someone else's, or open to others. */
function privateFolder(folder: string, uid: number): string {
  fs.mkdirSync(folder, { recursive: true, mode: 0o700 });

  if (
    !isPrivate(folder, uid) ||
    !fs.lstatSync(folder).isDirectory() ||
    (fs.lstatSync(folder).mode & 0o077) !== 0
  ) {
    throw new Error(`${folder} isn't a private folder of this user's. Not using it.`);
  }

  return folder;
}

/**
 * The folder for the lock and the run records: `$TMPDIR`, when it's private to this user, as on macOS. Otherwise, such
 * as the shared `/tmp`, a private folder of this user's own inside it. Decided by who owns the folder and who can
 * write to it, not by its name. `HEAVY_RUN_DIR` replaces `$TMPDIR` only under the Node test runner, so tests never touch a real
 * run's lock or records.
 */
export function heavyRunDir(
  tmp = (process.env.NODE_TEST_CONTEXT ? process.env.HEAVY_RUN_DIR : undefined) ?? os.tmpdir(),
  uid = process.getuid?.() ?? 0
): string {
  const real = fs.realpathSync(tmp);

  return isPrivate(real, uid) ? real : privateFolder(path.join(real, `heavy-run-${uid}`), uid);
}

export function runsDir(repo: string, base = heavyRunDir()): string {
  const id = createHash("sha256").update(path.resolve(repo)).digest("hex").slice(0, 12);

  return path.join(base, "heavy-runs", id);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isRecordedProcess(value: unknown): value is RecordedProcess {
  return isRecord(value) && typeof value.pid === "number" && typeof value.started === "string";
}

export function parseRunRecord(text: string): RunRecord | null {
  let value: unknown;

  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }

  if (
    !isRecord(value) ||
    !isRecordedProcess(value.runner) ||
    typeof value.group !== "number" ||
    typeof value.command !== "string" ||
    typeof value.repo !== "string" ||
    !Array.isArray(value.processes) ||
    !value.processes.every(isRecordedProcess)
  ) {
    return null;
  }

  return {
    runner: value.runner,
    group: value.group,
    command: value.command,
    repo: value.repo,
    processes: value.processes,
  };
}

/** Written to a new file and renamed into place, so a reader never sees half a record. */
export function writeRunRecord(dir: string, record: RunRecord): string {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  fs.chmodSync(path.dirname(dir), 0o700);

  const file = path.join(dir, `${record.runner.pid}.json`);
  const partial = `${file}.${process.pid}.tmp`;

  fs.writeFileSync(partial, JSON.stringify(record), { mode: 0o600 });
  fs.renameSync(partial, file);

  return file;
}

/**
 * The run records, trusted only if this user owns them and nobody else can write them: a record planted by someone
 * else, naming their PIDs, is never read.
 */
export function readRunRecords(
  dir: string,
  uid = process.getuid?.() ?? 0
): { file: string; record: RunRecord }[] {
  if (!fs.existsSync(dir) || !isPrivate(dir, uid) || !isPrivate(path.dirname(dir), uid)) {
    return [];
  }

  return fs.readdirSync(dir).flatMap((name) => {
    const file = path.join(dir, name);
    const record =
      name.endsWith(".json") && isPrivate(file, uid)
        ? parseRunRecord(fs.readFileSync(file, "utf8"))
        : null;

    return record ? [{ file, record }] : [];
  });
}

function parseHolder(text: string): LockHolder | null {
  try {
    const value: unknown = JSON.parse(text);

    return isRecord(value) &&
      typeof value.pid === "number" &&
      typeof value.repo === "string" &&
      typeof value.since === "string"
      ? { pid: value.pid, repo: value.repo, since: value.since }
      : null;
  } catch {
    return null;
  }
}

function refuseSymlink(file: string): void {
  try {
    if (fs.lstatSync(file).isSymbolicLink()) {
      throw new Error(`${file} is a symbolic link. Not using it: remove it, then run again.`);
    }
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) {
      throw error;
    }
  }
}

/**
 * Creates the file with its content only if nothing is there, in one step: the content goes in a file of its own first,
 * then a hard link gives it the name. So the lock never exists empty, and a link to a name already there, a symbolic
 * link included, fails.
 */
function createExclusive(file: string, text: string): boolean {
  const draft = `${file}.${process.pid}.${Date.now()}.draft`;

  fs.writeFileSync(draft, text, { flag: "wx", mode: 0o600 });

  try {
    fs.linkSync(draft, file);

    return true;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "EEXIST") {
      return false;
    }

    throw error;
  } finally {
    fs.rmSync(draft, { force: true });
  }
}

export function readLockHolder(file: string): LockHolder | null {
  refuseSymlink(file);

  try {
    return parseHolder(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

export function isStale(
  holder: LockHolder | null,
  isAlive: (pid: number) => boolean,
  now = Date.now()
): boolean {
  return !holder || !isAlive(holder.pid) || now - Date.parse(holder.since) > LOCK_MAX_AGE_MS;
}

/**
 * Removes a stale lock, only if it still has the holder that was found stale, while holding a second, short-lived
 * lock, so two runs, or a run and `cleanup:local`, can't both remove it and let two runs in. Says whether it removed it.
 */
export function breakStaleLock(
  file: string,
  found: LockHolder | null,
  isAlive: (pid: number) => boolean,
  now = Date.now()
): boolean {
  const breaker = `${file}.break`;

  refuseSymlink(breaker);

  if (
    !createExclusive(
      breaker,
      JSON.stringify({ pid: process.pid, since: new Date(now).toISOString() })
    )
  ) {
    if (now - fs.lstatSync(breaker).mtimeMs > BREAK_MAX_AGE_MS) {
      fs.rmSync(breaker, { force: true });
    }

    return false;
  }

  try {
    const again = readLockHolder(file);

    if (isStale(again, isAlive, now) && JSON.stringify(again) === JSON.stringify(found)) {
      fs.rmSync(file, { force: true });

      return true;
    }

    return false;
  } finally {
    fs.rmSync(breaker, { force: true });
  }
}

export type LockAttempt =
  | { status: "taken" }
  | { status: "busy"; holder: LockHolder | null }
  | { status: "retry" };

/**
 * One try at the lock. It's taken in one step, so two runs can't both get it. A stale lock is removed while holding a
 * second, short-lived lock, so two runs can't both remove it and then both take it.
 */
export function tryLock(
  file: string,
  me: LockHolder,
  isAlive: (pid: number) => boolean,
  now = Date.now()
): LockAttempt {
  refuseSymlink(file);

  if (createExclusive(file, JSON.stringify(me))) {
    return { status: "taken" };
  }

  const holder = readLockHolder(file);

  if (!isStale(holder, isAlive, now)) {
    return { status: "busy", holder };
  }

  return breakStaleLock(file, holder, isAlive, now)
    ? { status: "retry" }
    : { status: "busy", holder };
}

/** Removes the lock only if this holder has it. */
export function releaseLock(file: string, me: LockHolder): void {
  const holder = readLockHolder(file);

  if (holder && holder.pid === me.pid && holder.since === me.since) {
    fs.rmSync(file, { force: true });
  }
}

export function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);

    return true;
  } catch (error) {
    return error instanceof Error && "code" in error && error.code === "EPERM";
  }
}
