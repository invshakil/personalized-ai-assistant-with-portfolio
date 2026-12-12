// The Monthly brief against the local database: balances as they stood at a
// month's end, and spending by category against the month before. Everything
// is created under a unique zz-test- tag and removed afterwards.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { db } from "@/lib/db";
import { createAccount, createEntry, ensureCategory } from "@/services/money";
import { listAccountsWithBalances } from "@/services/money/accounts";
import { getMonthlyBrief } from "@/services/admin/monthlyBrief";
import { monthBounds } from "@/lib/briefMonth";

const TAG = `zz-test-brief-${Date.now()}`;
const MARCH = { year: 2021, month: 3 };
let accountId = "";
let expenseCat = "";

before(async () => {
  const account = await createAccount({
    name: `${TAG} Wallet`,
    type: "CASH",
    openingBalance: 10000,
  });
  accountId = account.id;
  expenseCat = await ensureCategory(`${TAG} Groceries`, "EXPENSE");
  const incomeCat = await ensureCategory(`${TAG} Salary`, "INCOME");
  const entry = (date: string, direction: "DEBIT" | "CREDIT", amount: number, categoryId: string) =>
    createEntry({ date, direction, amount, categoryId, accountId });
  await entry("2021-02-10", "DEBIT", 400, expenseCat);
  await entry("2021-03-10", "DEBIT", 1000, expenseCat);
  await entry("2021-04-05", "CREDIT", 500, incomeCat);
});

after(async () => {
  await db.moneyEntry.deleteMany({ where: { accountId } });
  await db.moneyAccount.deleteMany({ where: { id: accountId } });
  await db.moneyCategory.deleteMany({ where: { name: { startsWith: TAG } } });
  await db.$disconnect();
});

test("a balance as of a date counts only the entries up to it", async () => {
  const at = async (asOf?: Date) =>
    (await listAccountsWithBalances(asOf)).find((a) => a.id === accountId)?.balance;
  assert.equal(await at(monthBounds(MARCH).end), 8600);
  assert.equal(await at(), 9100);
});

test("the brief compares a category's spending with the month before", async () => {
  const brief = await getMonthlyBrief(MARCH, new Date(2026, 11, 12));
  const groceries = brief.money.categories.find((c) => c.categoryId === expenseCat);
  assert.equal(groceries?.total, 1000);
  assert.equal(groceries?.previous, 400);
  assert.equal(brief.month, "2021-03");
  assert.equal(brief.previousLabel, "February 2021");
  assert.equal(brief.lastYearLabel, "March 2020");
  assert.equal(brief.isCurrentMonth, false);
  assert.deepEqual(
    brief.trend.map((t) => t.period),
    ["2020-10", "2020-11", "2020-12", "2021-01", "2021-02", "2021-03"]
  );
});
