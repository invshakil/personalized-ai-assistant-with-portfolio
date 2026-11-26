import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { findViolations, parseAllowlist, parseNameStatus } from "../no-js-rule";

describe("parseNameStatus", () => {
  it("reads added, modified, deleted and renamed entries, including special characters", () => {
    const output =
      "A\0src/new.js\0M\0src/pages/files/public/[key].jsx\0D\0src/old.js\0R100\0src/a.js\0src/a.ts\0";

    assert.deepEqual(parseNameStatus(output), [
      { status: "A", path: "src/new.js" },
      { status: "M", path: "src/pages/files/public/[key].jsx" },
      { status: "D", path: "src/old.js" },
      { status: "R", path: "src/a.ts" },
    ]);
  });
});

describe("findViolations", () => {
  it("fails added and modified JavaScript under src", () => {
    const files = [
      { status: "A", path: "src/new.js" },
      { status: "M", path: "src/views/Thing.jsx" },
    ];

    assert.deepEqual(findViolations(files, []), ["src/new.js", "src/views/Thing.jsx"]);
  });

  it("passes a rename from JavaScript to TypeScript and fails a move that stays JavaScript", () => {
    const files = [
      { status: "R", path: "src/views/Converted.tsx" },
      { status: "R", path: "src/views/moved/StillJs.jsx" },
    ];

    assert.deepEqual(findViolations(files, []), ["src/views/moved/StillJs.jsx"]);
  });

  it("passes deleted files and TypeScript files", () => {
    const files = [
      { status: "D", path: "src/removed.js" },
      { status: "A", path: "src/added.ts" },
    ];

    assert.deepEqual(findViolations(files, []), []);
  });

  it("closes the .mjs and .cjs loophole under src", () => {
    assert.deepEqual(findViolations([{ status: "A", path: "src/sneaky.mjs" }], []), [
      "src/sneaky.mjs",
    ]);
  });

  it("checks every other location, and exempts only what is on the allowlist", () => {
    const files = [
      { status: "M", path: "next.config.js" },
      { status: "A", path: "new-tool.config.js" },
      { status: "A", path: "lib/moved-out-of-src.js" },
      { status: "A", path: "scripts/tool.mjs" },
    ];

    assert.deepEqual(findViolations(files, ["next.config.js"]), [
      "new-tool.config.js",
      "lib/moved-out-of-src.js",
      "scripts/tool.mjs",
    ]);
  });

  it("has no exemption for a modified file in a tests directory", () => {
    const files = [
      { status: "M", path: "tests/orders/billing.browser.cjs" },
      { status: "A", path: "tests/orders/new.test.mjs" },
      { status: "R", path: "tests/helpers/moved-from-src.js" },
    ];

    assert.deepEqual(findViolations(files, []), [
      "tests/orders/billing.browser.cjs",
      "tests/orders/new.test.mjs",
      "tests/helpers/moved-from-src.js",
    ]);
  });

  it("ignores static files in public", () => {
    assert.deepEqual(findViolations([{ status: "A", path: "public/vendor/widget.js" }], []), []);
  });
});

describe("parseAllowlist", () => {
  it("returns the listed paths", () => {
    assert.deepEqual(parseAllowlist('{"allowlist":[{"path":"next.config.js","reason":"x"}]}'), [
      "next.config.js",
    ]);
  });

  it("rejects a malformed file", () => {
    assert.throws(() => parseAllowlist('{"paths":[]}'), /allowlist/);
    assert.throws(() => parseAllowlist('{"allowlist":["next.config.js"]}'), /path/);
  });
});
