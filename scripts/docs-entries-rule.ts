import { createHash } from "node:crypto";

/**
 * Decisions and manual tests are one file per entry, so these two READMEs hold only their fixed text. Comparing the
 * whole text means an entry fails however it's written. To change a README on purpose, update its hash here too.
 */
export const README_SHA256: Record<string, string> = {
  "docs/DECISIONS.md": "134fe5091fcf30e37d5b414ac8383491e1642925ffc7866b88b8ab0d377c5667",
  "docs/MANUAL_TESTS.md": "ef640c98e42049bc2013b271d0b31cc9f587aae515c075bd124d140e3f1992aa",
};

const DECISION_FILE = /^(\d{4}-\d{2}-\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
const MANUAL_TEST_FILE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*\.md$/;

/** The same text hashes the same on Windows: its line endings and byte order mark don't count as a change. */
export function readmeHash(markdown: string): string {
  const text = markdown.replace(/^﻿/, "").replace(/\r\n?/g, "\n");

  return createHash("sha256").update(text).digest("hex");
}

export function readmeProblems(path: string, markdown: string): string[] {
  return readmeHash(markdown) === README_SHA256[path]
    ? []
    : [
        `${path}: this README may hold only its fixed text. Add an entry as its own file instead. ` +
          "To change the README on purpose, update its hash in scripts/docs-entries-rule.ts.",
      ];
}

/** Finder's .DS_Store and other hidden files aren't entries. */
const isVisible = (name: string) => !name.startsWith(".");

function isRealDate(date: string): boolean {
  const parsed = new Date(`${date}T00:00:00Z`);

  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date);
}

export function decisionFileProblems(names: string[]): string[] {
  return names.filter(isVisible).flatMap((name) => {
    const date = DECISION_FILE.exec(name)?.[1];

    return date !== undefined && isRealDate(date)
      ? []
      : [
          `docs/decisions/${name}: name it YYYY-MM-DD-short-slug.md, with the date the decision was made.`,
        ];
  });
}

export function manualTestFileProblems(names: string[]): string[] {
  return names
    .filter(isVisible)
    .filter((name) => !MANUAL_TEST_FILE.test(name))
    .map(
      (name) =>
        `docs/manual-tests/${name}: name it after what it tests, in lowercase words and hyphens, with no number.`
    );
}
