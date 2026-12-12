// Which month a brief request asks for. Pure — no database.
import { test } from "node:test";
import assert from "node:assert/strict";
import { requestedMonth } from "../month";

const NOW = new Date(2026, 11, 12); // 12 Dec 2026
const url = (q: string) => `http://localhost/api/admin/monthly-brief${q}`;

test("no month means the last full month", () => {
  assert.deepEqual(requestedMonth(url(""), NOW), { year: 2026, month: 11 });
});

test("this month and past months are allowed", () => {
  assert.deepEqual(requestedMonth(url("?month=2026-12"), NOW), { year: 2026, month: 12 });
  assert.deepEqual(requestedMonth(url("?month=2024-02"), NOW), { year: 2024, month: 2 });
});

test("a malformed or future month is an error", () => {
  assert.ok("error" in requestedMonth(url("?month=2026-1"), NOW));
  assert.ok("error" in requestedMonth(url("?month=2027-01"), NOW));
  assert.ok("error" in requestedMonth(url("?month=0099-12"), NOW));
});
