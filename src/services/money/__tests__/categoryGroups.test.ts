// Category groups: saving them, filtering the Ledger by them, and what merging
// or deleting a category does to them. Runs on the local database under a
// zz-test- tag and removes what it made.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import {
  createAccount,
  createCategoryGroup,
  createEntry,
  deleteCategory,
  deleteCategoryGroup,
  ensureCategory,
  getCategoryGroups,
  getEntriesPage,
  mergeCategories,
  parseEntryQuery,
  recordTransfer,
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
  // A transfer between the same accounts: no category, so never in a group.
  await recordTransfer({
    date: "2024-05-01",
    fromAccountId: accId,
    toAccountId: otherAccId,
    amount: 5,
    description: `${TAG} transfer`,
  });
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
  // Unique ignoring case, on create and on rename.
  await assert.rejects(
    createCategoryGroup({ name: `${TAG} BUILD`, categoryIds: [] }),
    /already exists/
  );
  const other = await createCategoryGroup({ name: `${TAG} Spare`, categoryIds: [] });
  await assert.rejects(updateCategoryGroup(other.id, { name: `${TAG} build` }), /already exists/);
  // Renaming a group to its own name in another case is fine.
  await updateCategoryGroup(other.id, { name: `${TAG} SPARE` });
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
  const tooMany = Array.from({ length: 501 }, (_, i) => `id-${i}`);
  await assert.rejects(
    createCategoryGroup({ name: `${TAG} Huge`, categoryIds: tooMany }),
    /at most 500/
  );
  await assert.rejects(updateCategoryGroup("no-such-group", { name: `${TAG} Nope` }));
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
  assert.equal(p.total, 4, "the transfer between these accounts is not in the group");
  const debits = await getEntriesPage({
    accountIds: [accId, otherAccId],
    groupIds: [g.id],
    direction: "DEBIT",
  });
  assert.deepEqual(
    [debits.total, debits.totalsByCurrency],
    [3, [{ currency: "BDT", income: 0, expense: 141, net: -141 }]]
  );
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

test("merging into a category already in the group doesn't fail", async () => {
  const keep = await ensureCategory(`${TAG} Tiles`, "EXPENSE");
  const drop = await ensureCategory(`${TAG} Tiles copy`, "EXPENSE");
  const g = await createCategoryGroup({ name: `${TAG} Floors`, categoryIds: [keep, drop] });
  await mergeCategories({ sourceId: drop, targetId: keep });
  const after = (await getCategoryGroups()).find((x) => x.id === g.id)!;
  assert.deepEqual(after.categoryIds, [keep]);
});

test("deleting a category takes it out of its groups", async () => {
  const temp = await ensureCategory(`${TAG} Temp cat`, "EXPENSE");
  const g = await createCategoryGroup({ name: `${TAG} With temp`, categoryIds: [temp, bricks] });
  const res = await deleteCategory(temp);
  assert.equal(res.deleted, true);
  const after = (await getCategoryGroups()).find((x) => x.id === g.id)!;
  assert.deepEqual(after.categoryIds, [bricks]);
});

test("deleting a group leaves its categories and entries alone", async () => {
  const g = await createCategoryGroup({ name: `${TAG} Temp`, categoryIds: [bricks] });
  await deleteCategoryGroup(g.id);
  assert.ok(await db.moneyCategory.findUnique({ where: { id: bricks } }));
  const p = await getEntriesPage({ accountIds: [accId, otherAccId], categoryIds: [bricks] });
  assert.equal(p.total, 2);
});
