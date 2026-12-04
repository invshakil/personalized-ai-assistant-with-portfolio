import { readdirSync, readFileSync } from "node:fs";

import {
  decisionFileProblems,
  manualTestFileProblems,
  README_SHA256,
  readmeProblems,
} from "./docs-entries-rule";

const repoFile = (path: string) => new URL(`../${path}`, import.meta.url);

function run(): number {
  const problems = [
    ...Object.keys(README_SHA256).flatMap((path) =>
      readmeProblems(path, readFileSync(repoFile(path), "utf8"))
    ),
    ...decisionFileProblems(readdirSync(repoFile("docs/decisions/"))),
    ...manualTestFileProblems(readdirSync(repoFile("docs/manual-tests/"))),
  ];

  if (problems.length === 0) {
    console.log("Decisions and manual tests are one file per entry.");

    return 0;
  }

  problems.forEach((problem) => console.error(problem));
  console.error('\nSee "Decisions, manual tests and status" in AGENTS.md.');

  return 1;
}

process.exitCode = run();
