// The Ledger's "By category" view. The row maths is pure; the sections and
// totals run on the local database under a zz-test- tag and remove what they made.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import {
  breakdownRows,
  createAccount,
  createCategoryGroup,
  createEntry,
  ensureCategory,
  getCategoryBreakdown,
  getEntriesPage,
  recordTransfer,
  updateCategory,
} from "@/services/money";
import { db } from "@/lib/db";

const d = (iso: string) => new Date(iso);

test("breakdownRows: sums per category and currency, with share of the same kind", () => {
  const names = new Map([
    ["a", { name: "Bricks", kind: "EXPENSE" as const }],
    ["b", { name: "Paint", kind: "EXPENSE" as const }],
    ["r", { name: "Refund", kind: "INCOME" as const }],
  ]);
  const rows = breakdownRows(
    [
      {
        categoryId: "a",
        currency: "BDT",
        direction: "DEBIT",
        amount: 300,
        count: 2,
        first: d("2024-01-05"),
        last: d("2024-03-01"),
      },
      {
        categoryId: "a",
        currency: "BDT",
        direction: "DEBIT",
        amount: 0,
        count: 0,
        first: null,
        last: null,
      },
      {
        categoryId: "b",
        currency: "BDT",
        direction: "DEBIT",
        amount: 100,
        count: 1,
        first: d("2024-02-01"),
        last: d("2024-02-01"),
      },
      {
        categoryId: "r",
        currency: "BDT",
        direction: "CREDIT",
        amount: 50,
        count: 1,
        first: d("2024-04-01"),
        last: d("2024-04-01"),
      },
      {
        categoryId: "zz-unknown",
        currency: "BDT",
        direction: "DEBIT",
        amount: 9,
        count: 1,
        first: null,
        last: null,
      },
    ],
    names
  );
  assert.deepEqual(
    rows.map((r) => [r.name, r.expense, r.income, r.count, r.share]),
    [
      ["Bricks", 300, 0, 2, 0.75],
      ["Paint", 100, 0, 1, 0.25],
      ["Refund", 0, 50, 1, 1],
    ]
  );
  assert.equal(rows[0].firstDate, "2024-01-05T00:00:00.000Z");
  assert.equal(rows[0].lastDate, "2024-03-01T00:00:00.000Z");
});

test("breakdownRows: kind comes from the entries; BDT first, then other currencies", () => {
  const names = new Map([["m", { name: "Misc" }]]);
  const cell = (currency: string, direction: "CREDIT" | "DEBIT", amount: number) => ({
    categoryId: "m",
    currency,
    direction,
    amount,
    count: 1,
    first: null,
    last: null,
  });
  const rows = breakdownRows(
    [
      cell("USD", "DEBIT", 5),
      cell("BDT", "CREDIT", 20),
      cell("AED", "DEBIT", 3),
      cell("BDT", "DEBIT", 7),
    ],
    names
  );
  assert.deepEqual(
    rows.map((r) => [r.kind, r.currency, r.expense, r.income]),
    [
      ["EXPENSE", "BDT", 7, 0],
      ["EXPENSE", "AED", 3, 0],
      ["EXPENSE", "USD", 5, 0],
      ["INCOME", "BDT", 0, 20],
    ]
  );
});

test("breakdownRows: `only` keeps a section to its own categories", () => {
  const names = new Map([
    ["a", { name: "A", kind: "EXPENSE" as const }],
    ["b", { name: "B", kind: "EXPENSE" as const }],
  ]);
  const cells = [
    {
      categoryId: "a",
      currency: "BDT",
      direction: "DEBIT" as const,
      amount: 1,
      count: 1,
      first: null,
      last: null,
    },
    {
      categoryId: "b",
      currency: "BDT",
      direction: "DEBIT" as const,
      amount: 3,
      count: 1,
      first: null,
      last: null,
    },
  ];
  const rows = breakdownRows(cells, names, new Set(["b"]));
  assert.deepEqual(
    rows.map((r) => [r.name, r.share]),
    [["B", 1]]
  );
});

const TAG = `zz-test-breakdown-${Date.now()}`;
let accId = "";
let otherId = "";
let bricks = "";
let wiring = "";
let food = "";
let structure = "";
let trade = "";

before(async () => {
  accId = (await createAccount({ name: `${TAG} Wallet`, type: "CASH" })).id;
  otherId = (await createAccount({ name: `${TAG} Other`, type: "CASH" })).id;
  bricks = await ensureCategory(`${TAG} Bricks`, "EXPENSE");
  wiring = await ensureCategory(`${TAG} Wiring`, "EXPENSE");
  food = await ensureCategory(`${TAG} Food`, "EXPENSE");
  const spend = (categoryId: string, amount: number, date: string) =>
    createEntry({
      date,
      direction: "DEBIT",
      amount,
      categoryId,
      accountId: accId,
      description: `${TAG} x`,
    });
  await spend(bricks, 100, "2024-01-10");
  await spend(bricks, 50, "2024-02-10");
  await spend(wiring, 30, "2024-03-10");
  await spend(food, 5, "2024-03-11");
  await recordTransfer({
    date: "2024-03-12",
    fromAccountId: accId,
    toAccountId: otherId,
    amount: 20,
  });
  // Wiring is in both groups.
  structure = (
    await createCategoryGroup({ name: `${TAG} Structure`, categoryIds: [bricks, wiring] })
  ).id;
  trade = (await createCategoryGroup({ name: `${TAG} Trade`, categoryIds: [wiring] })).id;
});

after(async () => {
  const accts = await db.moneyAccount.findMany({
    where: { name: { startsWith: TAG } },
    select: { id: true },
  });
  const ids = accts.map((a) => a.id);
  await db.moneyEntry.deleteMany({
    where: { OR: [{ accountId: { in: ids } }, { transferAccountId: { in: ids } }] },
  });
  await db.moneyCategoryGroup.deleteMany({ where: { name: { startsWith: TAG } } });
  await db.moneyAccount.deleteMany({ where: { id: { in: ids } } });
  await db.moneyCategory.deleteMany({ where: { name: { startsWith: TAG } } });
});

test("no groups: one section of every category; transfers left out", async () => {
  const b = await getCategoryBreakdown({ accountIds: [accId] });
  assert.equal(b.sections.length, 1);
  assert.equal(b.sections[0].name, "All categories");
  assert.deepEqual(
    b.sections[0].rows.map((r) => [r.name.replace(`${TAG} `, ""), r.expense, r.count]),
    [
      ["Bricks", 150, 2],
      ["Wiring", 30, 1],
      ["Food", 5, 1],
    ]
  );
  assert.equal(b.entryCount, 4);
  assert.deepEqual(b.totalsByCurrency, [{ currency: "BDT", income: 0, expense: 185, net: -185 }]);
  const bricksRow = b.sections[0].rows[0];
  assert.equal(bricksRow.firstDate?.slice(0, 10), "2024-01-10");
  assert.equal(bricksRow.lastDate?.slice(0, 10), "2024-02-10");
});

test("groups: a section per group with subtotals; a shared category counted once overall", async () => {
  const b = await getCategoryBreakdown({ accountIds: [accId], groupIds: [structure, trade] });
  assert.deepEqual(
    b.sections.map((s) => [s.name.replace(`${TAG} `, ""), s.totalsByCurrency[0]?.expense]),
    [
      ["Structure", 180],
      ["Trade", 30],
    ]
  );
  // 150 + 30, not 150 + 30 + 30.
  assert.deepEqual(b.totalsByCurrency, [{ currency: "BDT", income: 0, expense: 180, net: -180 }]);
  assert.equal(b.entryCount, 3);
});

test("a category picked on its own sits under Other categories", async () => {
  const b = await getCategoryBreakdown({
    accountIds: [accId],
    groupIds: [trade],
    categoryIds: [food],
  });
  assert.deepEqual(
    b.sections.map((s) => [s.name.replace(`${TAG} `, ""), s.rows.length]),
    [
      ["Trade", 1],
      ["Other categories", 1],
    ]
  );
  assert.equal(b.totalsByCurrency[0].expense, 35);
});

test("the date filter applies", async () => {
  const b = await getCategoryBreakdown({
    accountIds: [accId],
    from: "2024-02-01",
    to: "2024-02-28",
  });
  assert.deepEqual(
    b.sections[0].rows.map((r) => [r.name.replace(`${TAG} `, ""), r.expense]),
    [["Bricks", 50]]
  );
});

test("a category whose kind changed after it had entries still shows its money", async () => {
  const third = (await createAccount({ name: `${TAG} Third`, type: "CASH" })).id;
  const misc = await ensureCategory(`${TAG} Misc`, "EXPENSE");
  await createEntry({
    date: "2024-06-01",
    direction: "DEBIT",
    amount: 100,
    categoryId: misc,
    accountId: third,
    description: `${TAG} misc`,
  });
  await updateCategory(misc, { kind: "INCOME" });
  const b = await getCategoryBreakdown({ accountIds: [third] });
  const row = b.sections[0].rows[0];
  assert.deepEqual([row.kind, row.expense, row.income, row.share], ["EXPENSE", 100, 0, 1]);
  assert.deepEqual(b.sections[0].totalsByCurrency, b.totalsByCurrency);
});

test("the report's totals match the History totals for the same filters", async () => {
  const filterSets = [
    { accountIds: [accId] },
    { accountIds: [accId], direction: "DEBIT" as const },
    { accountIds: [accId], currencies: ["BDT"] },
    { accountIds: [accId], q: "x" },
    { accountIds: [accId], from: "2024-02-01", to: "2024-03-10" },
    { accountIds: [accId], groupIds: [structure, trade] },
    { accountIds: [accId], groupIds: [trade], categoryIds: [food] },
  ];
  for (const f of filterSets) {
    const [page, report] = await Promise.all([getEntriesPage(f), getCategoryBreakdown(f)]);
    assert.deepEqual(report.totalsByCurrency, page.totalsByCurrency, JSON.stringify(f));
  }
});
