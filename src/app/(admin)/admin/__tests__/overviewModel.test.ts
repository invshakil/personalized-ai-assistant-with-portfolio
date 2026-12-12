// The Overview's rules: which tiles show what, and what needs attention.
// Pure, made-up numbers. Run: node --import tsx --test "src/app/(admin)/admin/__tests__/overviewModel.test.ts"
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AdminOverview } from "@/types";
import type { UsageSummary } from "@/services/ai/types";
import { attentionItems, greetingFor, overviewTiles, percentOf } from "../overviewModel";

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

const due = (alert: "OVERDUE" | "PENDING") => ({
  tenantName: "zz-test-tenant",
  unitNumber: "A1",
  totalDue: 1500,
  monthsUnpaid: 1,
  alert,
});

test("rent past due comes first, as urgent, ahead of card debt", () => {
  const items = attentionItems(
    overview({
      property: { overdueCount: 2, totalDue: 3000, topDue: [due("PENDING"), due("OVERDUE")] },
      money: { cardDebt: 100 },
    }),
    null
  );
  assert.equal(items[0].key, "rent-overdue");
  assert.equal(items[0].tone, "negative");
  assert.match(items[0].text, /from 2 tenants, some of it overdue/);
  assert.equal(items[1].key, "card-debt");
});

test("rent not yet paid but not late is a heads-up, never called overdue", () => {
  const d = overview({
    property: { overdueCount: 2, totalDue: 3000, topDue: [due("PENDING"), due("PENDING")] },
  });
  const [item] = attentionItems(d, null);
  assert.equal(item.key, "rent-due");
  assert.equal(item.tone, "warning");
  assert.doesNotMatch(item.text, /overdue/);
  const rent = overviewTiles(d).find((t) => t.key === "rent");
  assert.equal(rent?.hint, "2 tenants still to pay");
  assert.equal(rent?.tone, "warning");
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
    overview({
      property: { net: -10, overdueCount: 1, totalDue: 900, topDue: [due("OVERDUE")] },
      money: { cardDebt: 5 },
    })
  );
  const by = (k: string) => tiles.find((t) => t.key === k);
  assert.equal(by("property")?.tone, "negative");
  assert.equal(by("rent")?.tone, "negative");
  assert.equal(by("rent")?.hint, "1 tenant still to pay");
  assert.equal(by("card")?.tone, "negative");
});

test("a negative savings rate stays negative on the tile", () => {
  const tiles = overviewTiles(overview({ money: { savings: -700, savingsRate: -0.35 } }));
  const savings = tiles.find((t) => t.key === "savings");
  assert.equal(savings?.hint, "-35% of income");
  assert.equal(savings?.tone, "negative");
});

test("greetingFor follows the time of day", () => {
  assert.equal(greetingFor(4), "Good evening");
  assert.equal(greetingFor(5), "Good morning");
  assert.equal(greetingFor(12), "Good afternoon");
  assert.equal(greetingFor(17), "Good evening");
});

test("percentOf clamps to 0–100 and handles nothing expected", () => {
  assert.equal(percentOf(50, 200), 25);
  assert.equal(percentOf(300, 200), 100);
  assert.equal(percentOf(5, 0), 0);
});
