// Category groups: saving them, filtering the Ledger by them, and what merging
// or deleting a category does to them. Runs on the local database under a
// zz-test- tag and removes what it made.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import {
  createAccount,
  createCategoryGroup,
  createEntry,
  deleteCategoryGroup,
  ensureCategory,
  getCategoryGroups,
  getEntriesPage,
  mergeCategories,
  parseEntryQuery,
  updateCategoryGroup,
} from "@/services/money";
import { db } from "@/lib/db";

const TAG = `zz-test-groups-${Date.now()}`;
let accId = "";
let otherAccId = "";
let bricks = "";
let paint = "";
let food = "";
let refund = "";

before(async () => {
  accId = (await createAccount({ name: `${TAG} Wallet`, type: "CASH" })).id;
  otherAccId = (await createAccount({ name: `${TAG} Other`, type: "CASH" })).id;
  bricks = await ensureCategory(`${TAG} Bricks`, "EXPENSE");
  paint = await ensureCategory(`${TAG} Paint`, "EXPENSE");
  food = await ensureCategory(`${TAG} Food`, "EXPENSE");
  refund = await ensureCategory(`${TAG} Refund`, "INCOME");
  const entry = (categoryId: string, amount: number, accountId = accId) =>
    createEntry({
      date: "2024-05-01",
      direction: categoryId === refund ? "CREDIT" : "DEBIT",
      amount,
      categoryId,
      accountId,
      description: `${TAG} entry`,
    });
  await entry(bricks, 100);
  await entry(paint, 40);
  await entry(food, 7);
  await entry(refund, 10);
  await entry(bricks, 1, otherAccId);
});

after(async () => {
  const accts = await db.moneyAccount.findMany({
    where: { name: { startsWith: TAG } },
    select: { id: true },
  });
  const ids = accts.map((a) => a.id);
  await db.moneyEntry.deleteMany({ where: { accountId: { in: ids } } });
  await db.moneyCategoryGroup.deleteMany({ where: { name: { startsWith: TAG } } });
  await db.moneyAccount.deleteMany({ where: { id: { in: ids } } });
  await db.moneyCategory.deleteMany({ where: { name: { startsWith: TAG } } });
});

test("parseEntryQuery reads groupIds", () => {
  assert.deepEqual(parseEntryQuery(new URLSearchParams("groupIds=a,b")).groupIds, ["a", "b"]);
});

test("a group saves with its categories; names are trimmed and must be unique", async () => {
  const g = await createCategoryGroup({ name: `  ${TAG} Build  `, categoryIds: [bricks, paint] });
  assert.equal(g.name, `${TAG} Build`);
  assert.deepEqual([...g.categoryIds].sort(), [bricks, paint].sort());
  const listed = (await getCategoryGroups()).find((x) => x.id === g.id);
  assert.ok(listed);
  await assert.rejects(
    createCategoryGroup({ name: `${TAG} Build`, categoryIds: [] }),
    /already exists/
  );
});

test("bad input is refused or dropped", async () => {
  await assert.rejects(createCategoryGroup({ name: "   ", categoryIds: [] }), /needs a name/);
  await assert.rejects(
    createCategoryGroup({ name: `${TAG} Ghost`, categoryIds: ["no-such-category"] }),
    /no longer exist/
  );
  // Non-string ids and duplicates are dropped rather than sent to the database.
  const g = await createCategoryGroup({
    name: `${TAG} Loose`,
    categoryIds: [food, food, 42, null],
  });
  assert.deepEqual(g.categoryIds, [food]);
  const notArray = await createCategoryGroup({ name: `${TAG} Scalar`, categoryIds: "x" });
  assert.deepEqual(notArray.categoryIds, []);
});

test("the Ledger filters by group, adds named categories, and still applies other filters", async () => {
  const g = (await getCategoryGroups()).find((x) => x.name === `${TAG} Build`)!;
  const scoped = { accountIds: [accId, otherAccId] };

  const byGroup = await getEntriesPage({ ...scoped, groupIds: [g.id] });
  assert.equal(byGroup.total, 3); // bricks ×2 and paint
  assert.deepEqual(byGroup.totalsByCurrency, [
    { currency: "BDT", income: 0, expense: 141, net: -141 },
  ]);

  const plusFood = await getEntriesPage({ ...scoped, groupIds: [g.id], categoryIds: [food] });
  assert.equal(plusFood.total, 4);

  const oneAccount = await getEntriesPage({ accountIds: [otherAccId], groupIds: [g.id] });
  assert.equal(oneAccount.total, 1, "the account filter still narrows a group");
});

test("a group can mix income and expense; totals keep them apart", async () => {
  const g = (await getCategoryGroups()).find((x) => x.name === `${TAG} Build`)!;
  await updateCategoryGroup(g.id, { categoryIds: [bricks, paint, refund] });
  const p = await getEntriesPage({ accountIds: [accId, otherAccId], groupIds: [g.id] });
  assert.deepEqual(p.totalsByCurrency, [{ currency: "BDT", income: 10, expense: 141, net: -131 }]);
});

test("renaming keeps the categories; a given list replaces the old one", async () => {
  const g = (await getCategoryGroups()).find((x) => x.name === `${TAG} Build`)!;
  const renamed = await updateCategoryGroup(g.id, { name: `${TAG} Building` });
  assert.equal(renamed.categoryIds.length, 3);
  const narrowed = await updateCategoryGroup(g.id, { categoryIds: [bricks] });
  assert.deepEqual(narrowed.categoryIds, [bricks]);
  await updateCategoryGroup(g.id, { name: `${TAG} Build`, categoryIds: [bricks, paint] });
});

test("merging a category: the kept one joins the merged one's groups", async () => {
  const g = (await getCategoryGroups()).find((x) => x.name === `${TAG} Build`)!;
  // Paint (in the group) folds into Food (not in it).
  await mergeCategories({ sourceId: paint, targetId: food });
  const after = (await getCategoryGroups()).find((x) => x.id === g.id)!;
  assert.deepEqual([...after.categoryIds].sort(), [bricks, food].sort());
  const p = await getEntriesPage({ accountIds: [accId, otherAccId], groupIds: [g.id] });
  assert.equal(p.total, 4, "the moved paint entry is still in the group, with food's own");
});

test("deleting a group leaves its categories and entries alone", async () => {
  const g = await createCategoryGroup({ name: `${TAG} Temp`, categoryIds: [bricks] });
  await deleteCategoryGroup(g.id);
  assert.ok(await db.moneyCategory.findUnique({ where: { id: bricks } }));
  const p = await getEntriesPage({ accountIds: [accId, otherAccId], categoryIds: [bricks] });
  assert.equal(p.total, 2);
});
