import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { findViolations, parseAllowlist, parseNameStatus } from "./no-js-rule";

function baseRef(args: string[]): string {
  const flagIndex = args.indexOf("--base");

  if (flagIndex !== -1) {
    const value = args[flagIndex + 1];

    if (!value) {
      throw new Error("--base needs a git ref, for example --base origin/main.");
    }

    return value;
  }

  return "origin/main";
}

function run(): number {
  const base = baseRef(process.argv.slice(2));
  const output = execFileSync(
    "git",
    ["diff", "--name-status", "--find-renames", "-z", `${base}...HEAD`],
    {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    }
  );
  const allowlist = parseAllowlist(
    readFileSync(new URL("./js-allowlist.json", import.meta.url), "utf8")
  );
  const violations = findViolations(parseNameStatus(output), allowlist);

  if (violations.length === 0) {
    console.log(`No new or changed JavaScript compared with ${base}.`);

    return 0;
  }

  violations.forEach((file) => console.error(`Convert ${file} to TypeScript in this PR.`));
  console.error(
    `\nSee the TypeScript rule in AGENTS.md. Exemptions live only in scripts/js-allowlist.json.`
  );

  return 1;
}

process.exitCode = run();
