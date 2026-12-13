// The Monthly brief against the local database: balances as they stood at a
// month's end, spending by category against the month before, and rent left
// unpaid on a month's bills once a later bill carried it forward. Everything
// is created under a unique zz-test- tag and removed afterwards.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { db } from "@/lib/db";
import { createAccount, createEntry, ensureCategory } from "@/services/money";
import { listAccountsWithBalances } from "@/services/money/accounts";
import { getMonthlyBrief } from "@/services/admin/monthlyBrief";
import { monthBounds } from "@/lib/briefMonth";
import { briefHeadlines } from "@/lib/monthlyBriefModel";

const TAG = `zz-test-brief-${Date.now()}`;
const MARCH = { year: 2001, month: 3 }; // far back, so no real data shares it
let accountId = "";
let expenseCat = "";
let tenantId = "";
let unitId = "";
const NOV = { year: 2001, month: 11 };
const DEC = { year: 2001, month: 12 };
const TODAY = new Date(2026, 11, 12);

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
  await entry("2001-02-10", "DEBIT", 400, expenseCat);
  await entry("2001-03-10", "DEBIT", 1000, expenseCat);
  await entry("2001-04-05", "CREDIT", 500, incomeCat);

  // A tenant misses November's 1,000. December's bill carries it (2,000 in
  // all) and is paid in full, so nothing is owed today.
  unitId = (
    await db.unit.create({ data: { unitNumber: `${TAG}-1A`, floor: "1st", monthlyRent: 1000 } })
  ).id;
  tenantId = (
    await db.tenant.create({
      data: { name: `${TAG}-tenant`, unitId, moveInDate: new Date(2001, 10, 1) },
    })
  ).id;
  await db.payment.create({
    data: { tenantId, unitId, ...NOV, rentDue: 1000, status: "PENDING" },
  });
  await db.payment.create({
    data: {
      tenantId,
      unitId,
      ...DEC,
      rentDue: 2000,
      carryForward: 1000,
      amountPaid: 2000,
      status: "PAID",
    },
  });
});

after(async () => {
  await db.payment.deleteMany({ where: { tenantId } });
  await db.tenant.deleteMany({ where: { id: tenantId } });
  await db.unit.deleteMany({ where: { id: unitId } });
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
  assert.equal(brief.money.biggestChange?.categoryId, expenseCat);
  assert.equal(brief.money.lastYear, null, "nothing was recorded in March 2000");
  assert.equal(brief.month, "2001-03");
  assert.equal(brief.previousLabel, "February 2001");
  assert.equal(brief.lastYearLabel, "March 2000");
  assert.equal(brief.isCurrentMonth, false);
  assert.deepEqual(
    brief.trend.map((t) => t.period),
    ["2000-10", "2000-11", "2000-12", "2001-01", "2001-02", "2001-03"]
  );
});

test("a past month's unpaid rent reads as unpaid on its bills, not owed today", async () => {
  const november = await getMonthlyBrief(NOV, TODAY);
  assert.equal(november.property.owed, 1000);
  assert.equal(november.property.tenantsOwing, 1);
  const lines = briefHeadlines(november);
  assert.ok(lines.includes("1 tenant had ৳1,000 unpaid on rent billed up to November."));
  assert.ok(!lines.some((l) => / owes? /.test(l)), "a cleared debt must not read as owed");

  const december = await getMonthlyBrief(DEC, TODAY);
  assert.equal(december.property.owed, 0, "December's payment cleared the carried rent");
  assert.equal(december.property.tenantsOwing, 0);
  assert.equal(december.property.current.collected, 2000);
  assert.deepEqual(
    december.property.previous,
    { collected: 0, advance: 0, expenses: 0, net: 0 },
    "November was billed, so it has records even with nothing paid"
  );
});
