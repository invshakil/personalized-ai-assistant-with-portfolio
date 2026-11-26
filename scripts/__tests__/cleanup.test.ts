import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { cleanTargets, parseCleanArgs } from "../clean-rule";
import { cleanupWorktrees, parseCleanupArgs, parseWorktrees } from "../worktree-rule";
import type { Git } from "../worktree-rule";

const MAIN = "/made-up/main";
const TIP = "tip-of-main";
const MERGED = "merged-tip";
const UNMERGED = "unmerged-tip";

function entry(path: string, head: string, branch?: string, extra: string[] = []): string {
  return [
    `worktree ${path}`,
    `HEAD ${head}`,
    branch ? `branch refs/heads/${branch}` : "detached",
    ...extra,
    "",
  ].join("\0");
}

interface Setup {
  worktrees: string[];
  dirty?: string[];
  statusFails?: string[];
  removeFails?: string[];
  fetchFails?: boolean;
  pruneFails?: boolean;
  /** Reflog entries per branch. A branch with commits has at least two: its creation and a commit. */
  reflogEntries?: Record<string, number>;
  reflogFails?: boolean;
  current?: string;
}

/** Answers like git, and records every call, so nothing touches a real repository. */
function fakeGit({
  worktrees,
  dirty = [],
  statusFails = [],
  removeFails = [],
  fetchFails = false,
  pruneFails = false,
  reflogEntries = {},
  reflogFails = false,
  current = MAIN,
}: Setup) {
  const calls: string[][] = [];

  const git: Git = (args, cwd) => {
    calls.push(args);

    switch (`${args[0]} ${args[1]}`) {
      case "fetch --quiet":
        if (fetchFails) {
          throw new Error("could not reach origin");
        }

        return "";
      case "rev-list origin/main":
        return `${TIP}\n${MERGED}\nolder\n`;
      case "rev-list --first-parent":
        return `${TIP}\nolder\n`;
      case "rev-parse --show-toplevel":
        return `${current}\n`;
      case "worktree list":
        return `${worktrees.join("\0")}\0`;
      case "status --porcelain":
        if (statusFails.includes(cwd ?? "")) {
          throw new Error("not a git repository");
        }

        return dirty.includes(cwd ?? "") ? " M src/file.ts\n" : "";

      case "reflog show": {
        if (reflogFails) {
          throw new Error("no reflog");
        }

        const branch = (args.at(-1) ?? "").replace("refs/heads/", "");

        return "entry\n".repeat(reflogEntries[branch] ?? 2);
      }

      case "worktree prune":
        if (pruneFails) {
          throw new Error("permission denied");
        }

        return "";
      case "worktree remove":
        if (removeFails.includes(args[2] ?? "")) {
          throw new Error("refused");
        }

        return "";
      default:
        return "";
    }
  };

  return {
    git,
    calls,
    removed: () => calls.filter((call) => call[1] === "remove").map((call) => call[2]),
  };
}

function run(setup: Setup, dryRun = false) {
  const fake = fakeGit(setup);
  const lines: string[] = [];
  const exitCode = cleanupWorktrees(fake.git, { dryRun }, (line) => lines.push(line));

  return { ...fake, lines, exitCode };
}

const mainEntry = entry(MAIN, TIP, "main");

describe("cleanupWorktrees decisions", () => {
  it("removes a clean worktree whose branch is merged", () => {
    const { removed, lines, exitCode } = run({
      worktrees: [mainEntry, entry("/made-up/merged", MERGED, "feat/done")],
    });

    assert.deepEqual(removed(), ["/made-up/merged"]);
    assert.ok(lines.includes("Removed /made-up/merged (feat/done is merged)."));
    assert.equal(exitCode, 0);
  });

  it("never removes the main folder, even on a merged branch", () => {
    const { removed, lines } = run({ worktrees: [entry(MAIN, MERGED, "feat/done")] });

    assert.deepEqual(removed(), []);
    assert.deepEqual(lines, [`Skipped ${MAIN}: the main folder.`]);
  });

  const skipCases: [string, string, string][] = [
    [
      "a branch that is not merged",
      entry("/made-up/x", UNMERGED, "feat/open"),
      "feat/open is not merged into origin/main",
    ],
    [
      "a new branch with no commits",
      entry("/made-up/x", TIP, "feat/new"),
      "feat/new has no commits of its own yet",
    ],
    ["a detached HEAD", entry("/made-up/x", MERGED), "detached HEAD, so it has no branch to check"],
    ["a long-lived branch", entry("/made-up/x", MERGED, "main"), "main is a long-lived branch"],
    [
      "a locked worktree",
      entry("/made-up/x", MERGED, "feat/done", ["locked reason"]),
      "it is locked",
    ],
    [
      "a missing folder",
      entry("/made-up/x", MERGED, "feat/done", [
        "prunable gitdir file points to non-existent location",
      ]),
      "its folder is missing. If it moved, run git worktree repair; otherwise git clears the entry after 3 months",
    ],
  ];

  for (const [name, worktree, reason] of skipCases) {
    it(`skips ${name} and says why`, () => {
      const { removed, lines } = run({ worktrees: [mainEntry, worktree] });

      assert.deepEqual(removed(), []);
      assert.ok(lines.includes(`Skipped /made-up/x: ${reason}.`));
    });
  }

  it("keeps a new branch cut from a merged tip, whose reflog holds only its creation", () => {
    const { removed, lines } = run({
      worktrees: [mainEntry, entry("/made-up/stacked", MERGED, "feat/stacked")],
      reflogEntries: { "feat/stacked": 1 },
    });

    assert.deepEqual(removed(), []);
    assert.ok(
      lines.includes("Skipped /made-up/stacked: feat/stacked has no commits of its own yet.")
    );
  });

  it("keeps a branch with an empty reflog", () => {
    const { removed } = run({
      worktrees: [mainEntry, entry("/made-up/expired", MERGED, "feat/expired")],
      reflogEntries: { "feat/expired": 0 },
    });

    assert.deepEqual(removed(), []);
  });

  it("keeps a worktree whose reflog cannot be read", () => {
    const { removed, lines } = run({
      worktrees: [mainEntry, entry("/made-up/odd", MERGED, "feat/done")],
      reflogFails: true,
    });

    assert.deepEqual(removed(), []);
    assert.ok(lines.includes("Skipped /made-up/odd: its history or status could not be checked."));
  });

  it("asks for untracked files whatever the git config says", () => {
    const { calls } = run({
      worktrees: [mainEntry, entry("/made-up/merged", MERGED, "feat/done")],
    });

    const wanted = ["status", "--porcelain", "--untracked-files=normal"];

    assert.ok(calls.some((call) => call.join("\0") === wanted.join("\0")));
  });

  it("skips a merged worktree with uncommitted changes", () => {
    const { removed, lines } = run({
      worktrees: [mainEntry, entry("/made-up/dirty", MERGED, "feat/done")],
      dirty: ["/made-up/dirty"],
    });

    assert.deepEqual(removed(), []);
    assert.ok(lines.includes("Skipped /made-up/dirty: it has uncommitted changes."));
  });

  it("skips a worktree whose status cannot be checked", () => {
    const { removed, lines } = run({
      worktrees: [mainEntry, entry("/made-up/odd", MERGED, "feat/done")],
      statusFails: ["/made-up/odd"],
    });

    assert.deepEqual(removed(), []);
    assert.ok(lines.includes("Skipped /made-up/odd: its history or status could not be checked."));
  });

  it("skips the worktree the command is running from", () => {
    const { removed, lines } = run({
      worktrees: [mainEntry, entry("/made-up/here", MERGED, "feat/done")],
      current: "/made-up/here",
    });

    assert.deepEqual(removed(), []);
    assert.ok(lines.includes("Skipped /made-up/here: this command is running from it."));
  });

  it("never forces a removal", () => {
    const { calls } = run({
      worktrees: [mainEntry, entry("/made-up/merged", MERGED, "feat/done")],
    });

    assert.ok(!calls.flat().includes("--force"));
    assert.ok(!calls.flat().includes("-f"));
  });
});

describe("cleanupWorktrees flow", () => {
  const worktrees = [
    mainEntry,
    entry("/made-up/merged", MERGED, "feat/done"),
    entry("/made-up/open", UNMERGED, "feat/open"),
  ];

  it("fetches first, and finishes with prune, keeping missing folders for the same time as git gc", () => {
    const { calls } = run({ worktrees });

    assert.deepEqual(calls[0], ["fetch", "--quiet", "origin", "main"]);
    assert.deepEqual(calls.at(-1), ["worktree", "prune", "--expire=3.months.ago"]);
  });

  it("removes and prunes nothing on a dry run", () => {
    const { removed, lines, calls } = run({ worktrees }, true);

    assert.deepEqual(removed(), []);
    assert.ok(lines.includes("Would remove /made-up/merged (feat/done is merged)."));
    assert.equal(
      calls.some((call) => call[1] === "prune"),
      false
    );
  });

  it("says so when prune fails after a removal, and exits with a failure", () => {
    const { removed, lines, exitCode } = run({ worktrees, pruneFails: true });

    assert.deepEqual(removed(), ["/made-up/merged"]);
    assert.ok(lines.includes("Could not prune: permission denied"));
    assert.equal(exitCode, 1);
  });

  it("removes nothing when the fetch fails", () => {
    const fake = fakeGit({ worktrees, fetchFails: true });

    assert.throws(
      () => cleanupWorktrees(fake.git, { dryRun: false }, () => undefined),
      /could not reach origin/
    );
    assert.deepEqual(fake.removed(), []);
  });

  it("carries on after a failed removal, and exits with a failure", () => {
    const { removed, lines, calls, exitCode } = run({
      worktrees: [...worktrees, entry("/made-up/merged-2", MERGED, "feat/done-2")],
      removeFails: ["/made-up/merged"],
    });

    assert.deepEqual(removed(), ["/made-up/merged", "/made-up/merged-2"]);
    assert.ok(lines.includes("Could not remove /made-up/merged: refused"));
    assert.deepEqual(calls.at(-1), ["worktree", "prune", "--expire=3.months.ago"]);
    assert.equal(exitCode, 1);
  });
});

describe("parseCleanupArgs", () => {
  it("reads --dry-run", () => {
    assert.deepEqual(parseCleanupArgs([]), { dryRun: false });
    assert.deepEqual(parseCleanupArgs(["--dry-run"]), { dryRun: true });
  });

  it("refuses anything else, so a typo is never a real run", () => {
    assert.throws(() => parseCleanupArgs(["--dryrun"]), /Unknown option/);
  });
});

describe("parseWorktrees", () => {
  it("reads every kind of entry, including spaces in a path", () => {
    const output = `${[
      entry("/made-up/main folder", TIP, "main"),
      entry("/made-up/detached", MERGED),
      entry("/made-up/locked", MERGED, "feat/a/b", ["locked", "prunable why"]),
    ].join("\0")}\0`;

    assert.deepEqual(parseWorktrees(output), [
      {
        path: "/made-up/main folder",
        head: TIP,
        branch: "main",
        bare: false,
        locked: false,
        prunable: false,
      },
      {
        path: "/made-up/detached",
        head: MERGED,
        branch: null,
        bare: false,
        locked: false,
        prunable: false,
      },
      {
        path: "/made-up/locked",
        head: MERGED,
        branch: "feat/a/b",
        bare: false,
        locked: true,
        prunable: true,
      },
    ]);
  });
});

describe("cleanTargets", () => {
  it("keeps node_modules itself on a normal clean", () => {
    assert.deepEqual(cleanTargets({ all: false }), [
      ".next",
      "out",
      "coverage",
      "tsconfig.tsbuildinfo",
      "node_modules/.cache",
    ]);
  });

  it("adds node_modules for --all", () => {
    assert.deepEqual(cleanTargets({ all: true }), [
      ...cleanTargets({ all: false }),
      "node_modules",
    ]);
  });
});

describe("parseCleanArgs", () => {
  it("reads --all", () => {
    assert.deepEqual(parseCleanArgs([]), { all: false });
    assert.deepEqual(parseCleanArgs(["--all"]), { all: true });
  });

  for (const args of [["--dry-run"], ["--al"], ["--all", "--dry-run"]]) {
    it(`refuses ${JSON.stringify(args)}, so it is never a real run`, () => {
      assert.throws(() => parseCleanArgs(args), /Unknown option/);
    });
  }
});
