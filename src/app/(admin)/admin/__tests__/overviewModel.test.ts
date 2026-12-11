// The Overview's rules: which tiles show what, and what needs attention.
// Pure, made-up numbers. Run: node --import tsx --test "src/app/(admin)/admin/__tests__/overviewModel.test.ts"
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AdminOverview } from "@/types";
import type { UsageSummary } from "@/services/ai/types";
import { attentionItems, overviewTiles, percentOf } from "../overviewModel";

const money = { income: 0, costs: 0, salaries: 0, expenses: 0, net: 0 };

function overview(
  patch: {
    finance?: Partial<AdminOverview["finance"]>;
    property?: Partial<AdminOverview["property"]>;
    money?: Partial<AdminOverview["money"]>;
  } = {}
): AdminOverview {
  return {
    monthLabel: "March 2099",
    fiscalYear: "2098-2099",
    finance: {
      month: { ...money, income: 1000, net: 400 },
      fiscalYear: money,
      subscriptionRunRate: 50,
      subscriptionCount: 2,
      ...patch.finance,
    },
    property: {
      collected: 800,
      expected: 1000,
      expenses: 100,
      net: 700,
      occupiedUnits: 3,
      totalUnits: 4,
      overdueCount: 0,
      totalDue: 0,
      topDue: [],
      ...patch.property,
    },
    money: {
      income: 2000,
      expense: 1500,
      savings: 500,
      savingsRate: 0.25,
      cashPosition: 9000,
      cardDebt: 0,
      owedByMe: 0,
      owedToMe: 0,
      topCategory: { id: "c1", name: "Food", total: 600 },
      ...patch.money,
    },
  };
}

const usage = (overBudget: boolean) => ({ overBudget }) as UsageSummary;

test("nothing needs attention when every number is healthy", () => {
  assert.deepEqual(attentionItems(overview(), usage(false)), []);
});

test("overdue rent comes first and names the count and total", () => {
  const items = attentionItems(
    overview({ property: { overdueCount: 2, totalDue: 3000 }, money: { cardDebt: 100 } }),
    null
  );
  assert.equal(items[0].key, "rent-overdue");
  assert.equal(items[0].tone, "negative");
  assert.match(items[0].text, /^2 tenants overdue/);
  assert.equal(items[1].key, "card-debt");
});

test("rent still due but not overdue is a warning, not an alarm", () => {
  const [item] = attentionItems(overview({ property: { totalDue: 500 } }), null);
  assert.equal(item.key, "rent-due");
  assert.equal(item.tone, "warning");
});

test("overspending, AI over budget and a business loss are each flagged", () => {
  const keys = attentionItems(
    overview({
      money: { savings: -200 },
      finance: { month: { ...money, net: -50 } },
    }),
    usage(true)
  ).map((i) => i.key);
  assert.deepEqual(keys, ["ai-budget", "overspend", "business-loss"]);
});

test("tiles keep all eight numbers and their links", () => {
  const tiles = overviewTiles(overview());
  assert.equal(tiles.length, 8);
  assert.equal(tiles.find((t) => t.key === "cash")?.href, "/admin/money/accounts");
  assert.equal(
    tiles.find((t) => t.key === "spend")?.href,
    "/admin/money/entries?type=DEBIT&period=this_month&category=c1"
  );
});

test("tiles colour losses and debts, and say why", () => {
  const tiles = overviewTiles(
    overview({ property: { net: -10, overdueCount: 1, totalDue: 900 }, money: { cardDebt: 5 } })
  );
  const by = (k: string) => tiles.find((t) => t.key === k);
  assert.equal(by("property")?.tone, "negative");
  assert.equal(by("rent")?.hint, "1 tenant overdue");
  assert.equal(by("card")?.tone, "negative");
  assert.equal(by("spend")?.hint, "40% of spending");
});

test("percentOf clamps to 0–100 and handles nothing expected", () => {
  assert.equal(percentOf(50, 200), 25);
  assert.equal(percentOf(300, 200), 100);
  assert.equal(percentOf(5, 0), 0);
});
