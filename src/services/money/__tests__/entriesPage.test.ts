// The Ledger's paging: one page of rows, with the count and totals over every
// matching entry. The pure parts need no database; the paging itself runs on the
// local database under a unique zz-test- tag and removes what it made.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import {
  createAccount,
  createEntry,
  ensureCategory,
  foldCurrencyTotals,
  getEntriesPage,
  parseEntryPage,
  recordTransfer,
} from "@/services/money";
import { db } from "@/lib/db";

test("foldCurrencyTotals: income, expense and net per currency, transfers left out", () => {
  const totals = foldCurrencyTotals([
    { currency: "USD", direction: "CREDIT", amount: 50 },
    { currency: "BDT", direction: "DEBIT", amount: 300 },
    { currency: "BDT", direction: "CREDIT", amount: 1000 },
    { currency: "BDT", direction: "TRANSFER", amount: 999 },
    { currency: "EUR", direction: "DEBIT", amount: 20 },
  ]);
  assert.deepEqual(totals, [
    { currency: "BDT", income: 1000, expense: 300, net: 700 },
    { currency: "EUR", income: 0, expense: 20, net: -20 },
    { currency: "USD", income: 50, expense: 0, net: 50 },
  ]);
});

test("foldCurrencyTotals: only transfers → no totals", () => {
  assert.deepEqual(foldCurrencyTotals([{ currency: "BDT", direction: "TRANSFER", amount: 5 }]), []);
});

test("parseEntryPage: no page param → null, so the whole list is served", () => {
  assert.equal(parseEntryPage(new URLSearchParams("period=all")), null);
});

test("parseEntryPage: bad numbers fall back to page 1 and the default size", () => {
  assert.deepEqual(parseEntryPage(new URLSearchParams("page=abc&pageSize=-4")), {
    page: 1,
    pageSize: undefined,
  });
  assert.deepEqual(parseEntryPage(new URLSearchParams("page=3&pageSize=100")), {
    page: 3,
    pageSize: 100,
  });
});

const TAG = `zz-test-ledger-page-${Date.now()}`;
let accId = "";
let otherAccId = "";

before(async () => {
  const acc = await createAccount({ name: `${TAG} Wallet`, type: "CASH", openingBalance: 0 });
  const other = await createAccount({ name: `${TAG} Other`, type: "CASH", openingBalance: 0 });
  accId = acc.id;
  otherAccId = other.id;
  const exp = await ensureCategory(`${TAG} Materials`, "EXPENSE");
  const inc = await ensureCategory(`${TAG} Salary`, "INCOME");
  // Five entries on the same day, so the order rests on the tie-breakers.
  for (let i = 0; i < 3; i++) {
    await createEntry({
      date: "2024-03-10",
      direction: "DEBIT",
      amount: 100,
      categoryId: exp,
      accountId: accId,
      description: `${TAG} expense ${i}`,
    });
  }
  for (let i = 0; i < 2; i++) {
    await createEntry({
      date: "2024-03-10",
      direction: "CREDIT",
      amount: 500,
      categoryId: inc,
      accountId: accId,
      description: `${TAG} income ${i}`,
    });
  }
  // A transfer counts as a row but not as income or expense.
  await recordTransfer({
    date: "2024-03-10",
    fromAccountId: accId,
    toAccountId: otherAccId,
    amount: 50,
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
  await db.moneyAccount.deleteMany({ where: { id: { in: ids } } });
  await db.moneyCategory.deleteMany({ where: { name: { startsWith: TAG } } });
});

test("getEntriesPage: pages cover every row once, and the totals cover all pages", async () => {
  const opts = { accountIds: [accId], sortBy: "amount" as const, sortDir: "desc" as const };
  const seen: string[] = [];
  for (const page of [1, 2, 3]) {
    const p = await getEntriesPage(opts, { page, pageSize: 2 });
    assert.equal(p.total, 6);
    assert.equal(p.page, page);
    assert.equal(p.rows.length, 2);
    assert.deepEqual(p.totalsByCurrency, [
      { currency: "BDT", income: 1000, expense: 300, net: 700 },
    ]);
    seen.push(...p.rows.map((r) => r.id));
  }
  assert.equal(new Set(seen).size, 6, "no row repeated or skipped across pages");
});

test("getEntriesPage: the count and totals follow the filters", async () => {
  const debits = await getEntriesPage({ accountIds: [accId], direction: "DEBIT" }, { pageSize: 2 });
  assert.equal(debits.total, 3);
  assert.deepEqual(debits.totalsByCurrency, [
    { currency: "BDT", income: 0, expense: 300, net: -300 },
  ]);
  const searched = await getEntriesPage({ accountIds: [accId], q: `${TAG} income` });
  assert.equal(searched.total, 2);
  assert.deepEqual(searched.totalsByCurrency, [
    { currency: "BDT", income: 1000, expense: 0, net: 1000 },
  ]);
  const usd = await getEntriesPage({ accountIds: [accId], currencies: ["USD"] });
  assert.deepEqual([usd.total, usd.totalsByCurrency.length], [0, 0]);
});

test("getEntriesPage: a page past the end serves the last page", async () => {
  const p = await getEntriesPage({ accountIds: [accId] }, { page: 99, pageSize: 4 });
  assert.equal(p.page, 2);
  assert.equal(p.rows.length, 2);
});

test("getEntriesPage: no matches → page 1, no rows, no totals", async () => {
  const p = await getEntriesPage({ accountIds: [accId], q: `${TAG} nothing` }, { page: 5 });
  assert.deepEqual([p.page, p.total, p.rows.length, p.totalsByCurrency.length], [1, 0, 0, 0]);
});

test("getEntriesPage: the page size is capped at 500", async () => {
  const p = await getEntriesPage({ accountIds: [accId] }, { pageSize: 10_000 });
  assert.equal(p.pageSize, 500);
});
