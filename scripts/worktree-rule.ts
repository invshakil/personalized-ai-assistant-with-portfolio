export interface Worktree {
  path: string;
  head: string | null;
  branch: string | null;
  bare: boolean;
  locked: boolean;
  prunable: boolean;
}

export type Git = (args: string[], cwd?: string) => string;

const BASE_BRANCH = "origin/main";
const LONG_LIVED_BRANCHES = new Set(["main"]);
// The same grace period as `git gc`. A missing folder may only have moved, or be on a volume that isn't mounted.
const PRUNE_EXPIRY = "--expire=3.months.ago";

/** Reads `git worktree list --porcelain -z`: NUL-terminated attributes, with an empty one between worktrees. */
export function parseWorktrees(output: string): Worktree[] {
  const worktrees: Worktree[] = [];
  let current: Worktree | null = null;

  for (const line of output.split("\0")) {
    const [name = "", ...rest] = line.split(" ");
    const value = rest.join(" ");

    if (name === "worktree") {
      current = {
        path: value,
        head: null,
        branch: null,
        bare: false,
        locked: false,
        prunable: false,
      };
      worktrees.push(current);
    } else if (current && name === "HEAD") {
      current.head = value;
    } else if (current && name === "branch") {
      current.branch = value.replace(/^refs\/heads\//, "");
    } else if (current && (name === "bare" || name === "locked" || name === "prunable")) {
      current[name] = true;
    }
  }

  return worktrees;
}

export function parseCleanupArgs(args: string[]): { dryRun: boolean } {
  const unknown = args.filter((arg) => arg !== "--dry-run");

  // A mistyped --dry-run must not turn into a real run.
  if (unknown.length > 0) {
    throw new Error(`Unknown option: ${unknown.join(" ")}. The only option is --dry-run.`);
  }

  return { dryRun: args.length > 0 };
}

interface History {
  all: Set<string>;
  firstParent: Set<string>;
}

/** Why this worktree must stay, or null if it can go. Stops at the first reason. */
function reasonToKeep(
  worktree: Worktree,
  isMain: boolean,
  isCurrent: boolean,
  history: History,
  git: Git
): string | null {
  const { branch, head, path } = worktree;

  if (isMain) {
    return "the main folder";
  }

  if (isCurrent) {
    return "this command is running from it";
  }

  if (worktree.bare || worktree.prunable) {
    return worktree.bare
      ? "a bare repository"
      : "its folder is missing. If it moved, run git worktree repair; otherwise git clears the entry after 3 months";
  }

  if (worktree.locked) {
    return "it is locked";
  }

  if (!branch || !head) {
    return "detached HEAD, so it has no branch to check";
  }

  if (LONG_LIVED_BRANCHES.has(branch)) {
    return `${branch} is a long-lived branch`;
  }

  if (!history.all.has(head)) {
    return `${branch} is not merged into ${BASE_BRANCH}`;
  }

  // Being on main isn't enough to call a branch merged: a branch only just cut has no work to merge, and someone may be
  // about to use it. PRs land with merge commits, so a merged tip is off main's first-parent line. A branch cut from a
  // merged tip is off it too, but its reflog holds only its creation. An expired reflog keeps a worktree, not loses it.
  if (history.firstParent.has(head)) {
    return `${branch} has no commits of its own yet`;
  }

  try {
    const reflog = git(["reflog", "show", "--format=%gs", `refs/heads/${branch}`]);

    if (reflog.split("\n").filter(Boolean).length <= 1) {
      return `${branch} has no commits of its own yet`;
    }

    // Spelled out, because status.showUntrackedFiles=no would hide new files, and git worktree remove wouldn't object.
    const changes = git(["status", "--porcelain", "--untracked-files=normal"], path);

    return changes.trim() === "" ? null : "it has uncommitted changes";
  } catch {
    return "its history or status could not be checked";
  }
}

/** Returns the exit code. Fails before touching anything if the merge state can't be trusted. */
export function cleanupWorktrees(
  git: Git,
  { dryRun }: { dryRun: boolean },
  log: (line: string) => void
): number {
  git(["fetch", "--quiet", "origin", "main"]);

  const history: History = {
    all: new Set(git(["rev-list", BASE_BRANCH]).split("\n").filter(Boolean)),
    firstParent: new Set(
      git(["rev-list", "--first-parent", BASE_BRANCH]).split("\n").filter(Boolean)
    ),
  };
  const currentFolder = git(["rev-parse", "--show-toplevel"]).trim();
  const worktrees = parseWorktrees(git(["worktree", "list", "--porcelain", "-z"]));
  let exitCode = 0;

  worktrees.forEach((worktree, index) => {
    // Git always lists the main folder first.
    const reason = reasonToKeep(
      worktree,
      index === 0,
      worktree.path === currentFolder,
      history,
      git
    );

    if (reason) {
      log(`Skipped ${worktree.path}: ${reason}.`);
    } else if (dryRun) {
      log(`Would remove ${worktree.path} (${worktree.branch} is merged).`);
    } else {
      try {
        // No --force, so git refuses too if the folder changed after the check above.
        git(["worktree", "remove", worktree.path]);
        log(`Removed ${worktree.path} (${worktree.branch} is merged).`);
      } catch (error) {
        exitCode = 1;
        log(
          `Could not remove ${worktree.path}: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    }
  });

  if (!dryRun) {
    try {
      git(["worktree", "prune", PRUNE_EXPIRY]);
    } catch (error) {
      exitCode = 1;
      log(`Could not prune: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  return exitCode;
}
