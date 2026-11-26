import { readFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  decisionFileProblems,
  manualTestFileProblems,
  README_SHA256,
  readmeProblems,
} from "../docs-entries-rule";

const READMES = Object.keys(README_SHA256);
const readme = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const windows = (text: string) => text.replace(/\n/g, "\r\n");

for (const path of READMES) {
  describe(`readmeProblems: ${path}`, () => {
    const fixed = readme(path);

    it("accepts its fixed text", () => {
      assert.deepEqual(readmeProblems(path, fixed), []);
    });

    it("accepts its fixed text with Windows line endings or a byte order mark", () => {
      assert.deepEqual(readmeProblems(path, windows(fixed)), []);
      assert.deepEqual(readmeProblems(path, `\ufeff${fixed}`), []);
    });

    const additions: [string, string][] = [
      ["a # heading", "\n## 2026-11-19: Made-up entry (#1)\n\nText.\n"],
      ["a heading underlined with ---", "\n2026-11-19: Made-up entry\n---\n\nText.\n"],
      ["a heading underlined with ===", "\n2026-11-19: Made-up entry\n===\n\nText.\n"],
      ["a bold title", "\n**2026-11-19: Made-up entry**\n\nText.\n"],
      ["a heading with Windows line endings", "\r\n## 2026-11-19: Made-up entry\r\n\r\nText.\r\n"],
      ["a heading inside a blockquote", "\n> ## 2026-11-19: Made-up entry\n>\n> Text.\n"],
      ["plain text", "\nMade-up entry.\n"],
    ];

    for (const [name, entry] of additions) {
      it(`fails ${name} added at the end`, () => {
        assert.equal(readmeProblems(path, `${fixed}${entry}`).length, 1);
      });
    }

    it("fails an entry added to a Windows copy of the file", () => {
      assert.equal(
        readmeProblems(path, windows(`${fixed}\n**2026-11-19: Made-up entry**\n`)).length,
        1
      );
    });

    it("fails an entry added inside the template, and a line taken out", () => {
      assert.equal(
        readmeProblems(path, fixed.replace("```md\n", "```md\n## 2026-11-19: Made-up entry\n"))
          .length,
        1
      );
      assert.equal(readmeProblems(path, fixed.slice(fixed.indexOf("\n") + 1)).length, 1);
    });
  });
}

describe("decisionFileProblems", () => {
  it("accepts a dated, slugged name", () => {
    assert.deepEqual(decisionFileProblems(["2026-11-18-pricing-matrix-client-groups.md"]), []);
  });

  it("ignores hidden files", () => {
    assert.deepEqual(
      decisionFileProblems([".DS_Store", "._2026-11-18-made-up.md", ".gitkeep"]),
      []
    );
  });

  for (const name of [
    "pricing-matrix.md",
    "2026-11-18.md",
    "2026-13-01-made-up.md",
    "2026-02-30-made-up.md",
    "2026-11-18-Made_Up.md",
    "2026-11-18-made-up.txt",
  ]) {
    it(`refuses ${name}`, () => {
      assert.equal(decisionFileProblems([name]).length, 1);
    });
  }
});

describe("manualTestFileProblems", () => {
  it("accepts a name that says what it tests", () => {
    assert.deepEqual(manualTestFileProblems(["pricing-matrix-client-groups.md"]), []);
  });

  it("ignores hidden files", () => {
    assert.deepEqual(manualTestFileProblems([".DS_Store", "._pricing-matrix.md", ".gitkeep"]), []);
  });

  for (const name of [
    "26-pricing-matrix.md",
    "26.md",
    "Pricing-Matrix.md",
    "pricing_matrix.md",
    "pricing-matrix.txt",
  ]) {
    it(`refuses ${name}`, () => {
      assert.equal(manualTestFileProblems([name]).length, 1);
    });
  }
});
