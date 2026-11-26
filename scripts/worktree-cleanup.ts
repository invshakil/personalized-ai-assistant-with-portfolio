import { execFileSync } from "node:child_process";

import { cleanupWorktrees, parseCleanupArgs } from "./worktree-rule";
import type { Git } from "./worktree-rule";

const git: Git = (args, cwd) =>
  execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });

function run(): number {
  try {
    return cleanupWorktrees(git, parseCleanupArgs(process.argv.slice(2)), (line) =>
      console.log(line)
    );
  } catch (error) {
    console.error(`Nothing removed. ${error instanceof Error ? error.message : String(error)}`);

    return 1;
  }
}

process.exitCode = run();
