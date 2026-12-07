// Pure tests for the service revenue rebuild: which months a service bills.
//
// Run: node --import tsx --test src/services/property/__tests__/serviceRevenue.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { billedByService, monthsBetween, type BillableAssignment } from "../serviceRevenue";

const d = (s: string) => new Date(`${s}T00:00:00`);
const JAN_TO_JUN = monthsBetween(d("2026-01-15"), d("2026-06-03"));

const wifi = (over: Partial<BillableAssignment>): BillableAssignment => ({
  serviceId: "wifi",
  monthlyFee: 500,
  startDate: d("2026-01-01"),
  endDate: null,
  tenantFrom: d("2025-01-01"),
  tenantUntil: null,
  ...over,
});

test("monthsBetween covers every calendar month, across a year end", () => {
  assert.deepEqual(
    monthsBetween(d("2025-11-20"), d("2026-02-01")).map((m) => `${m.year}-${m.month}`),
    ["2025-11", "2025-12", "2026-1", "2026-2"]
  );
  assert.equal(JAN_TO_JUN.length, 6);
});

test("an open assignment bills every month in the period", () => {
  const row = billedByService([wifi({})], JAN_TO_JUN).get("wifi");
  assert.deepEqual(row, [500, 500, 500, 500, 500, 500]);
});

test("a service started or ended mid-month bills that whole month", () => {
  const row = billedByService(
    [wifi({ startDate: d("2026-02-20"), endDate: d("2026-04-10") })],
    JAN_TO_JUN
  ).get("wifi");
  assert.deepEqual(row, [0, 500, 500, 500, 0, 0]);
});

test("nothing is billed after the tenant leaves, even if the service was never ended", () => {
  const row = billedByService([wifi({ tenantUntil: d("2026-03-15") })], JAN_TO_JUN).get("wifi");
  assert.deepEqual(row, [500, 500, 500, 0, 0, 0]);
});

test("nothing is billed before a scheduled tenant moves in", () => {
  const row = billedByService([wifi({ tenantFrom: d("2026-05-01") })], JAN_TO_JUN).get("wifi");
  assert.deepEqual(row, [0, 0, 0, 0, 500, 500]);
});

test("tenants on the same service add up, to the paisa", () => {
  const row = billedByService(
    [wifi({ monthlyFee: 500.1 }), wifi({ monthlyFee: 499.2, startDate: d("2026-06-01") })],
    JAN_TO_JUN
  ).get("wifi");
  assert.deepEqual(row, [500.1, 500.1, 500.1, 500.1, 500.1, 999.3]);
});
