import { spawnSync } from "node:child_process";

import { readAuditCounts } from "./audit-summary";

// Yarn 1's exit code is a severity bitmask that counts low and moderate findings even with --level high,
// and a failed request can look like "info only". So the result comes from the JSON summary instead.
function run(): number {
  const result = spawnSync(
    "yarn",
    ["audit", "--groups", "dependencies", "--level", "high", "--json"],
    {
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
      shell: process.platform === "win32",
    }
  );
  const { high, critical } = readAuditCounts(result.stdout ?? "");

  if (high + critical > 0) {
    console.error(
      `yarn audit found ${high} high and ${critical} critical. Run: yarn audit --groups dependencies --level high`
    );

    return 1;
  }

  console.log("yarn audit found no high or critical advisories in production dependencies.");

  return 0;
}

process.exitCode = run();
