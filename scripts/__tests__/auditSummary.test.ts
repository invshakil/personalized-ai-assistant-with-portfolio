import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { readAuditCounts } from "../audit-summary";

const summary = (high: number, critical: number): string =>
  JSON.stringify({
    type: "auditSummary",
    data: { vulnerabilities: { low: 44, moderate: 24, high, critical } },
  });

describe("readAuditCounts", () => {
  it("reads the counts and ignores low and moderate", () => {
    assert.deepEqual(readAuditCounts(`{"type":"auditAdvisory","data":{}}\n${summary(0, 0)}\n`), {
      high: 0,
      critical: 0,
    });
    assert.deepEqual(readAuditCounts(summary(2, 1)), { high: 2, critical: 1 });
  });

  it("throws when there is no summary, so a failed audit cannot pass", () => {
    assert.throws(() => readAuditCounts(""), /no summary/);
    assert.throws(() => readAuditCounts("error An unexpected error occurred\n"), /no summary/);
  });
});
