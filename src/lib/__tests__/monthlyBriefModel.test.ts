// The Monthly brief's sentences, tiles and comparisons. Pure — no database.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { MonthlyBrief } from "@/types";
import {
  briefHeadlines,
  briefTiles,
  categoryChanges,
  collectionRate,
  trendRows,
  versus,
} from "../monthlyBriefModel";
import { isAfter, lastFullMonth, monthOptions, parseMonthKey, shiftMonth } from "@/lib/briefMonth";

const zeroBiz = { income: 0, costs: 0, net: 0 };
const zeroProp = { collected: 0, advance: 0, expenses: 0, net: 0 };
const zeroMoney = { income: 0, expense: 0, savings: 0, savingsRate: 0 };

function brief(over: Partial<MonthlyBrief> = {}): MonthlyBrief {
  return {
    month: "2026-11",
    monthLabel: "November 2026",
    previousLabel: "October 2026",
    lastYearLabel: "November 2025",
    isCurrentMonth: false,
    business: { current: zeroBiz, previous: zeroBiz, lastYear: zeroBiz, topClient: null },
    property: {
      current: zeroProp,
      previous: zeroProp,
      lastYear: zeroProp,
      expected: 0,
      owed: 0,
      tenantsOwing: 0,
      occupiedUnits: 0,
      totalUnits: 0,
    },
    money: {
      current: zeroMoney,
      previous: zeroMoney,
      lastYear: zeroMoney,
      categories: [],
      biggestChange: null,
    },
    balances: { cash: 0, cardDebt: 0, asOf: "2026-11-30T17:59:59.999Z" },
    trend: [],
    ...over,
  };
}

test("versus says more, less, same, or that there are no records", () => {
  assert.equal(versus(1500, 1000, "October"), "৳500 more than October");
  assert.equal(versus(1500, null, "October"), "no records for October");
  assert.equal(versus(-200, 300, "October"), "৳500 less than October");
  assert.equal(versus(10.2, 10.4, "October"), "same as October");
});

test("tiles show each result against last month and last year", () => {
  const tiles = briefTiles(
    brief({
      business: {
        current: { income: 9000, costs: 4000, net: 5000 },
        previous: { income: 7000, costs: 4000, net: 3000 },
        lastYear: { income: 9000, costs: 3000, net: 6000 },
        topClient: null,
      },
    })
  );
  const biz = tiles.find((t) => t.key === "business");
  assert.equal(biz?.value, "৳5,000");
  assert.equal(biz?.tone, "positive");
  assert.equal(biz?.hint, "৳2,000 more than October · ৳1,000 less than November 2025");
  assert.deepEqual(
    tiles.map((t) => t.label),
    ["Business net", "Property net", "Personal savings"]
  );
});

test("headlines lead with savings, then the business and the flats", () => {
  const lines = briefHeadlines(
    brief({
      money: {
        current: { income: 10000, expense: 7000, savings: 3000, savingsRate: 0.3 },
        previous: { income: 10000, expense: 8000, savings: 2000, savingsRate: 0.2 },
        lastYear: zeroMoney,
        categories: [],
        biggestChange: null,
      },
      business: {
        current: { income: 9000, costs: 4000, net: 5000 },
        previous: zeroBiz,
        lastYear: zeroBiz,
        topClient: null,
      },
      property: {
        ...brief().property,
        current: { collected: 2000, advance: 0, expenses: 3000, net: -1000 },
      },
    })
  );
  assert.equal(
    lines[0],
    "You kept ৳3,000 of the ৳10,000 you earned (30%), ৳1,000 more than October."
  );
  assert.equal(lines[1], "The business made ৳5,000 and the flats lost ৳1,000.");
});

test("spending more than earned is said plainly, never as a negative saving", () => {
  const [line] = briefHeadlines(
    brief({
      money: {
        current: { income: 5000, expense: 6500, savings: -1500, savingsRate: -0.3 },
        previous: zeroMoney,
        lastYear: zeroMoney,
        categories: [],
        biggestChange: null,
      },
    })
  );
  assert.equal(line, "You spent ৳1,500 more than the ৳5,000 you earned.");
});

test("an empty month says so, and skips ventures with no activity", () => {
  assert.deepEqual(briefHeadlines(brief()), ["No personal income or spending was recorded."]);
});

test("the biggest spending change and unpaid rent are called out", () => {
  const lines = briefHeadlines(
    brief({
      money: {
        current: zeroMoney,
        previous: zeroMoney,
        lastYear: zeroMoney,
        categories: [
          { categoryId: "a", name: "zz-test-Rent", total: 5000, previous: 5000 },
          { categoryId: "b", name: "zz-test-Groceries", total: 1400, previous: 1000 },
          { categoryId: "c", name: "zz-test-Travel", total: 0, previous: 900 },
        ],
        biggestChange: { categoryId: "c", name: "zz-test-Travel", total: 0, previous: 900 },
      },
      property: { ...brief().property, owed: 3000, tenantsOwing: 2 },
    })
  );
  assert.ok(
    lines.includes("The biggest change in spending was zz-test-Travel: ৳0, ৳900 less than October.")
  );
  assert.ok(lines.includes("2 tenants had ৳3,000 unpaid on rent billed up to November."));
});

test("category changes: spending more is bad, less is good", () => {
  const rows = categoryChanges(
    brief({
      money: {
        current: zeroMoney,
        previous: zeroMoney,
        lastYear: zeroMoney,
        categories: [
          { categoryId: "a", name: "A", total: 1400, previous: 1000 },
          { categoryId: "b", name: "B", total: 500, previous: 800 },
          { categoryId: "c", name: "C", total: 0, previous: 0 },
        ],
        biggestChange: null,
      },
    })
  );
  assert.deepEqual(
    rows.map((r) => [r.name, r.diff, r.tone]),
    [
      ["A", 400, "negative"],
      ["B", -300, "positive"],
    ]
  );
});

test("collection rate is null with nothing billed", () => {
  assert.equal(collectionRate(brief()), null);
  const b = brief({
    property: {
      ...brief().property,
      expected: 4000,
      current: { collected: 2000, advance: 1000, expenses: 0, net: 3000 },
    },
  });
  assert.equal(collectionRate(b), 75);
});

test("trend rows get short month names", () => {
  const rows = trendRows(
    brief({ trend: [{ period: "2026-06", business: 1, property: 2, savings: 3 }] })
  );
  assert.equal(rows[0].label, "Jun");
});

test("month helpers: parse, shift across years, last full month, options", () => {
  assert.deepEqual(parseMonthKey("2026-01"), { year: 2026, month: 1 });
  assert.equal(parseMonthKey("2026-13"), null);
  assert.equal(parseMonthKey("26-1"), null);
  assert.deepEqual(shiftMonth({ year: 2026, month: 1 }, -1), { year: 2025, month: 12 });
  assert.deepEqual(shiftMonth({ year: 2026, month: 11 }, -12), { year: 2025, month: 11 });
  assert.deepEqual(lastFullMonth(new Date(2026, 0, 15)), { year: 2025, month: 12 });
  assert.ok(isAfter({ year: 2027, month: 1 }, { year: 2026, month: 12 }));
  const opts = monthOptions(new Date(2026, 11, 12), 3);
  assert.deepEqual(
    opts.map((o) => o.value),
    ["2026-12", "2026-11", "2026-10"]
  );
  assert.equal(opts[0].label, "December 2026 (so far)");
});

test("a month with no records is never compared as zero, and zero isn't green", () => {
  const [biz] = briefTiles(
    brief({ business: { current: zeroBiz, previous: null, lastYear: null, topClient: null } })
  );
  assert.equal(biz.hint, "no records for October · no records for November 2025");
  assert.equal(biz.tone, "neutral");
});

test("unpaid rent says owe only for the current month, in the singular", () => {
  const property = { ...brief().property, owed: 900, tenantsOwing: 1 };
  assert.ok(
    briefHeadlines(brief({ property })).includes(
      "1 tenant had ৳900 unpaid on rent billed up to November."
    )
  );
  assert.ok(
    briefHeadlines(brief({ property, isCurrentMonth: true })).includes(
      "1 tenant owes ৳900 on rent billed up to November."
    )
  );
});
