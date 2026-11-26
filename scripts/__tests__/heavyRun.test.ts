import { spawn, spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, it } from "node:test";

import {
  breakStaleLock,
  heavyRunDir,
  isAlive,
  isStale,
  liveRun,
  LOCK_MAX_AGE_MS,
  mergeOwned,
  ownedBy,
  parseProcessTable,
  readRunRecords,
  releaseLock,
  runsDir,
  stillRunning,
  tryLock,
  writeRunRecord,
} from "../heavy-run-rule";
import type { LockHolder, ProcessInfo, RunRecord } from "../heavy-run-rule";

const REPO = path.resolve(__dirname, "../..");
const START = "Thu Nov 12 13:03:32 2026";
const entry = (pid: number, ppid: number, pgid: number, started = START): ProcessInfo => ({
  pid,
  ppid,
  pgid,
  started,
});

/**
 * heavy-run and cleanup:local read `ps`, stop process groups, run at `nice` and trust only files with Unix permissions,
 * none of which Windows has. Linux CI and macOS are where they run; native Windows isn't supported
 * (CI on Linux and macOS are the supported platforms).
 */
const ON_WINDOWS = process.platform === "win32";
const SUITE = ON_WINDOWS
  ? "heavy-run and cleanup:local: skipped on Windows, which has no ps, process groups, nice or Unix file permissions; CI on Linux runs them"
  : "heavy-run and cleanup:local";

describe(SUITE, { skip: ON_WINDOWS }, () => {
  let dir = "";

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "heavy-run-test-"));
  });

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  describe("the process table", () => {
    it("reads pid, parent, group and start time, and leaves out zombies, which have already ended", () => {
      assert.deepEqual(
        parseProcessTable(
          `  101     1   101 Ss   ${START}\n 2002   101   101 S+   Fri Nov 13 01:02:03 2026\n 3003 101 101 Z ${START}\nnoise\n`
        ),
        [entry(101, 1, 101), entry(2002, 101, 101, "Fri Nov 13 01:02:03 2026")]
      );
    });

    it("owns the command, everything it started, and its group, including a server in a group of its own", () => {
      const table = [
        entry(10, 1, 10), // heavy-run, not part of the run
        entry(20, 10, 20), // the command, leading its group
        entry(21, 20, 20), // a child
        entry(30, 20, 30), // Playwright's server, detached
        entry(31, 30, 30), // its worker
        entry(40, 1, 20), // an orphan still in the group
        entry(50, 1, 50), // someone else's
      ];

      assert.deepEqual(
        ownedBy([20], 20, table)
          .map(({ pid }) => pid)
          .sort(),
        [20, 21, 30, 31, 40]
      );
    });

    it("keeps every process ever seen in the run, and stops only those with the same start time", () => {
      const record: RunRecord = {
        runner: { pid: 10, started: START },
        group: 20,
        command: "made-up",
        repo: REPO,
        processes: [],
      };
      const seen = mergeOwned(mergeOwned(record, [entry(20, 10, 20), entry(30, 20, 30)]), [
        entry(20, 10, 20),
      ]);

      assert.deepEqual(seen.processes, [
        { pid: 20, started: START },
        { pid: 30, started: START },
      ]);
      // 30 was given to a new process since: never stopped.
      assert.deepEqual(
        stillRunning(seen.processes, [
          entry(20, 1, 20),
          entry(30, 1, 30, "Sat Nov 14 09:00:00 2026"),
        ]),
        [entry(20, 1, 20)]
      );
    });
  });

  describe("what cleanup:local may stop of an abandoned run", () => {
    const OLD = "Thu Nov 12 09:00:00 2026";
    const NEW = "Fri Nov 13 10:00:00 2026";
    const abandoned: RunRecord = {
      runner: { pid: 10, started: OLD },
      group: 4242,
      command: "made-up build",
      repo: REPO,
      processes: [
        { pid: 4242, started: OLD },
        { pid: 4243, started: OLD },
      ],
    };

    it("stops nothing once the run's group number belongs to someone else, such as Shakil's yarn start", () => {
      // The run ended; 4242 is now a new process leading its own group, with a child: the review's scenario.
      const table = [
        entry(4242, 1, 4242, NEW),
        entry(4250, 4242, 4242, NEW),
        entry(4251, 4250, 4242, NEW),
      ];

      assert.deepEqual(liveRun(abandoned, table), []);
    });

    it("stops a recorded process still running, what it started since, and its group while it is still in it", () => {
      const table = [
        entry(4243, 1, 4242, OLD), // recorded, still in the run's group
        entry(4260, 4243, 4242, NEW), // started by it since the last snapshot
        entry(4261, 1, 4242, NEW), // an orphan still in the group
        entry(4300, 1, 4300, NEW), // someone else's
      ];

      assert.deepEqual(
        liveRun(abandoned, table)
          .map(({ pid }) => pid)
          .sort(),
        [4243, 4260, 4261]
      );
    });

    it("stops a recorded process that has left the group, and what it started, but not the group", () => {
      const table = [
        entry(4243, 1, 5000, OLD),
        entry(4270, 4243, 5000, NEW),
        entry(4280, 1, 4242, NEW),
      ];

      assert.deepEqual(
        liveRun(abandoned, table)
          .map(({ pid }) => pid)
          .sort(),
        [4243, 4270]
      );
    });
  });

  describe("the lock folder", () => {
    const uid = process.getuid?.() ?? 0;

    it("is $TMPDIR when it is private to this user, as on macOS", () => {
      fs.chmodSync(dir, 0o700);
      assert.equal(heavyRunDir(dir, uid), fs.realpathSync(dir));
    });

    it("is a private folder of the user's own inside a folder others can write to, such as /tmp", () => {
      fs.chmodSync(dir, 0o1777);

      const own = heavyRunDir(dir, uid);

      assert.equal(own, path.join(fs.realpathSync(dir), `heavy-run-${uid}`));
      assert.equal(fs.statSync(own).mode & 0o077, 0);
    });

    it("is decided by owner and permissions, not by name: a link to an open folder is followed, then judged", () => {
      const open = fs.mkdtempSync(path.join(os.tmpdir(), "heavy-run-open-"));
      const link = path.join(dir, "tmp-link");

      fs.chmodSync(open, 0o1777);
      fs.symlinkSync(open, link);
      assert.equal(heavyRunDir(link, uid), path.join(fs.realpathSync(open), `heavy-run-${uid}`));
      fs.rmSync(open, { recursive: true, force: true });
    });

    it("refuses a private folder inside /tmp that's a symbolic link, or that others can read", () => {
      fs.chmodSync(dir, 0o1777);
      fs.symlinkSync(os.tmpdir(), path.join(dir, `heavy-run-${uid}`));
      assert.throws(() => heavyRunDir(dir, uid), /private folder/);

      const open = fs.mkdtempSync(path.join(os.tmpdir(), "heavy-run-open-"));

      fs.chmodSync(open, 0o1777);
      fs.mkdirSync(path.join(open, `heavy-run-${uid}`));
      fs.chmodSync(path.join(open, `heavy-run-${uid}`), 0o755);
      assert.throws(() => heavyRunDir(open, uid), /private folder/);
      fs.rmSync(open, { recursive: true, force: true });
    });
  });

  describe("the lock", () => {
    const me: LockHolder = { pid: 111, repo: REPO, since: new Date().toISOString() };
    const other: LockHolder = {
      pid: 222,
      repo: "/made-up/other-project",
      since: new Date().toISOString(),
    };
    const alive = (pids: number[]) => (pid: number) => pids.includes(pid);

    it("is taken by one run, and the next waits while the holder lives", () => {
      const file = path.join(dir, "heavy-run.lock");

      assert.deepEqual(tryLock(file, me, alive([111, 222])), { status: "taken" });
      assert.deepEqual(tryLock(file, other, alive([111, 222])), { status: "busy", holder: me });
    });

    it("is freed when its holder is gone, or too old, and then taken in a new try", () => {
      const file = path.join(dir, "heavy-run.lock");

      tryLock(file, other, alive([222]));
      assert.deepEqual(tryLock(file, me, alive([111])), { status: "retry" });
      assert.deepEqual(tryLock(file, me, alive([111])), { status: "taken" });
      assert.equal(isStale(me, alive([111]), Date.parse(me.since) + LOCK_MAX_AGE_MS + 1), true);
    });

    it("refuses a symbolic link, even one that points nowhere", () => {
      const file = path.join(dir, "heavy-run.lock");

      fs.symlinkSync(path.join(dir, "made-up-target"), file);
      assert.throws(() => tryLock(file, me, alive([111])), /symbolic link/);
      assert.equal(fs.existsSync(path.join(dir, "made-up-target")), false);
    });

    it("is removed by cleanup only through the short lock, and only if it still has the stale holder", () => {
      const file = path.join(dir, "heavy-run.lock");

      tryLock(file, other, alive([222]));
      // Another run is removing it right now: leave it.
      fs.writeFileSync(`${file}.break`, "{}");
      assert.equal(breakStaleLock(file, other, alive([])), false);
      assert.equal(fs.existsSync(file), true);
      fs.rmSync(`${file}.break`);
      // A new holder took it meanwhile: leave it.
      assert.equal(breakStaleLock(file, me, alive([])), false);
      assert.equal(breakStaleLock(file, other, alive([])), true);
      assert.equal(fs.existsSync(file), false);
    });

    it("never exists empty: it appears with its holder already in it, and leaves no draft behind", () => {
      const file = path.join(dir, "heavy-run.lock");

      tryLock(file, me, alive([111]));
      assert.deepEqual(JSON.parse(fs.readFileSync(file, "utf8")), me);
      assert.deepEqual(fs.readdirSync(dir), ["heavy-run.lock"]);
    });

    it("is released only by its holder", () => {
      const file = path.join(dir, "heavy-run.lock");

      tryLock(file, me, alive([111]));
      releaseLock(file, other);
      assert.equal(fs.existsSync(file), true);
      releaseLock(file, me);
      assert.equal(fs.existsSync(file), false);
    });

    it(
      "goes to exactly one of many runs trying at the same moment",
      { timeout: 60_000 },
      async () => {
        const file = path.join(dir, "heavy-run.lock");
        const attempt = path.join(dir, "attempt.ts");

        fs.writeFileSync(
          attempt,
          `import { tryLock } from ${JSON.stringify(path.join(REPO, "scripts/heavy-run-rule.ts"))}
console.log(tryLock(${JSON.stringify(file)}, { pid: process.pid, repo: 'made-up', since: new Date().toISOString() }, () => true).status)`
        );

        const tries = Array.from(
          { length: 8 },
          () =>
            new Promise<string>((resolve) => {
              const child = spawn(path.join(REPO, "node_modules/.bin/tsx"), [attempt], {
                stdio: ["ignore", "pipe", "ignore"],
              });
              let output = "";

              child.stdout.on("data", (chunk: Buffer) => {
                output += chunk.toString();
              });
              child.on("exit", () => resolve(output.trim()));
            })
        );

        const results = await Promise.all(tries);

        assert.equal(results.filter((status) => status === "taken").length, 1);
        assert.equal(results.filter((status) => status === "busy").length, 7);
      }
    );
  });

  describe("run records", () => {
    it("are kept per repo, and read back whole", () => {
      const record: RunRecord = {
        runner: { pid: 10, started: START },
        group: 20,
        command: "made-up",
        repo: REPO,
        processes: [{ pid: 20, started: START }],
      };
      const runs = runsDir(REPO, dir);

      writeRunRecord(runs, record);
      fs.writeFileSync(path.join(runs, "broken.json"), "{");
      assert.deepEqual(
        readRunRecords(runs).map(({ record: read }) => read),
        [record]
      );
      assert.notEqual(runsDir("/made-up/other-project", dir), runs);
    });

    it("are ignored if someone else could have written them: open to others, or a symbolic link", () => {
      const runs = runsDir(REPO, dir);
      const planted: RunRecord = {
        runner: { pid: 1, started: START },
        group: 1,
        command: "made-up planted",
        repo: REPO,
        processes: [{ pid: 1, started: START }],
      };
      const file = writeRunRecord(runs, planted);

      fs.chmodSync(file, 0o666);
      assert.deepEqual(readRunRecords(runs), []);
      fs.chmodSync(file, 0o600);
      fs.renameSync(file, path.join(dir, "elsewhere.json"));
      fs.symlinkSync(path.join(dir, "elsewhere.json"), file);
      assert.deepEqual(readRunRecords(runs), []);
      fs.rmSync(file);
      fs.chmodSync(runs, 0o777);
      fs.renameSync(path.join(dir, "elsewhere.json"), file);
      assert.deepEqual(readRunRecords(runs), []);
    });
  });

  describe("heavy-run and cleanup:local, for real", () => {
    it(
      "stop an abandoned run, including a server it started in a group of its own, and nothing else",
      { timeout: 60_000 },
      async () => {
        const env = { ...process.env, HEAVY_RUN_DIR: dir, NODE_TEST_CONTEXT: "child-v8" };
        const script = path.join(dir, "made-up-run.js");
        const bystander = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], {
          stdio: "ignore",
        });

        fs.writeFileSync(
          script,
          `const { spawn } = require('node:child_process')
spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore', detached: true }).unref()
setInterval(() => {}, 1000)`
        );

        const runner = spawn(
          path.join(REPO, "node_modules/.bin/tsx"),
          ["scripts/heavy-run.ts", process.execPath, script],
          {
            cwd: REPO,
            env,
            stdio: "ignore",
          }
        );
        const runs = runsDir(REPO, dir);

        for (let waited = 0; waited < 20_000; waited += 250) {
          if ((readRunRecords(runs)[0]?.record.processes.length ?? 0) >= 2) {
            break;
          }

          await new Promise((resolve) => setTimeout(resolve, 250));
        }

        const recorded = readRunRecords(runs)[0]?.record.processes ?? [];

        assert.ok(recorded.length >= 2);
        // The agent's session ends without a word.
        runner.kill("SIGKILL");

        // Its output says what it stopped, or what it couldn't.
        const cleanup = spawnSync(
          path.join(REPO, "node_modules/.bin/tsx"),
          ["scripts/cleanup-local.ts"],
          {
            cwd: REPO,
            env,
            encoding: "utf8",
          }
        );

        assert.match(cleanup.stdout, /Stopped \d+ process\(es\)[\s\S]*Local cleanup: done/);
        assert.equal(cleanup.status, 0);

        for (const { pid } of recorded) {
          assert.equal(isAlive(pid), false);
        }

        assert.equal(isAlive(bystander.pid ?? 0), true);
        assert.deepEqual(readRunRecords(runs), []);
        bystander.kill();
      }
    );
  });
});
