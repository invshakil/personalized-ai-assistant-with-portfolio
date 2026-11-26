import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { cleanTargets, parseCleanArgs } from "./clean-rule";

// From the script's location, so this only ever cleans the folder it lives in.
const root = fileURLToPath(new URL("..", import.meta.url));

function run(): number {
  let options: { all: boolean };

  try {
    options = parseCleanArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`Nothing removed. ${error instanceof Error ? error.message : String(error)}`);

    return 1;
  }

  for (const target of cleanTargets(options)) {
    rmSync(join(root, target), { recursive: true, force: true });
    console.log(`Removed ${target}`);
  }

  if (!options.all) {
    return 0;
  }

  // Here, not chained in package.json: Yarn adds flags to the last command only, so they'd never reach the check above.
  const install = spawnSync("yarn", ["install", "--frozen-lockfile"], {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  return install.status ?? 1;
}

process.exitCode = run();
