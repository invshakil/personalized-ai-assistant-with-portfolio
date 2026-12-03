// Loan discounts against the local database: a discount lowers what is left on a
// loan without moving money, alone or together with a payment.
//
// Everything is created under a unique TAG and removed in after().
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import {
  applyDiscount,
  createAccount,
  createBeneficiary,
  createObligation,
  deleteDiscount,
  deleteEntry,
  getAccountBalance,
  getBeneficiaries,
  getBeneficiaryDetail,
  recordPayment,
  updateEntry,
} from "@/services/money";
import { db } from "@/lib/db";

const TAG = `zz-test-discount-${Date.now()}`;

let accId = "";
let benId = "";

before(async () => {
  const acc = await createAccount({ name: `${TAG} Cash`, type: "CASH", openingBalance: 10000 });
  accId = acc.id;
  const ben = await createBeneficiary({ name: `${TAG} Shop` });
  benId = ben.id;
});

after(async () => {
  const bens = await db.beneficiary.findMany({
    where: { name: { startsWith: TAG } },
    select: { id: true },
  });
  const benIds = bens.map((b) => b.id);
  await db.moneyEntry.deleteMany({
    where: { OR: [{ accountId: accId }, { beneficiaryId: { in: benIds } }] },
  });
  // Discounts go with their loans (FK cascade).
  await db.beneficiaryObligation.deleteMany({ where: { beneficiaryId: { in: benIds } } });
  await db.beneficiary.deleteMany({ where: { id: { in: benIds } } });
  await db.moneyAccount.deleteMany({ where: { id: accId } });
  await db.$disconnect();
});

async function newDue(amount: number) {
  const o = await createObligation({
    beneficiaryId: benId,
    type: "LOAN",
    direction: "OWED_BY_ME",
    amount,
    startDate: "2026-10-01",
  });
  return o.id;
}

async function left(obligationId: string): Promise<number> {
  const d = await getBeneficiaryDetail(benId);
  const o = d?.obligations.find((x) => x.id === obligationId);
  assert.ok(o, "loan should be on the person");
  return o.outstanding;
}

test("pay half of a due, then a discount closes it without touching the account", async () => {
  const due = await newDue(1000);
  const balance0 = await getAccountBalance(accId);

  await recordPayment({
    beneficiaryId: benId,
    amount: 500,
    date: "2026-11-01",
    obligationId: due,
    accountId: accId,
  });
  assert.equal(await left(due), 500);

  await applyDiscount({ beneficiaryId: benId, obligationId: due, amount: 500, date: "2026-11-02" });
  assert.equal(await left(due), 0);

  // Only the real payment left the account.
  assert.equal(await getAccountBalance(accId), balance0 - 500);

  const detail = await getBeneficiaryDetail(benId);
  const o = detail?.obligations.find((x) => x.id === due);
  assert.equal(o?.totalPaid, 500);
  assert.equal(o?.totalDiscounted, 500);
  assert.ok(detail?.discounts.some((d) => d.obligationId === due && d.amount === 500));

  // A further discount on a settled due is refused.
  await assert.rejects(
    applyDiscount({ beneficiaryId: benId, obligationId: due, amount: 1, date: "2026-11-03" }),
    /Nothing is left/
  );
});

test("a discount given with a payment is saved with it and removed with it", async () => {
  const due = await newDue(1000);
  const entry = await recordPayment({
    beneficiaryId: benId,
    amount: 600,
    date: "2026-11-05",
    obligationId: due,
    accountId: accId,
    discount: 400,
  });
  assert.equal(await left(due), 0);

  const linked = await db.obligationDiscount.findMany({ where: { paymentEntryId: entry.id } });
  assert.equal(linked.length, 1);

  await deleteEntry(entry.id);
  assert.equal(await left(due), 1000);
  assert.equal(await db.obligationDiscount.count({ where: { obligationId: due } }), 0);
});

test("a payment whose discount is too big is not saved at all", async () => {
  const due = await newDue(1000);
  const before = await db.moneyEntry.count({ where: { obligationId: due } });
  await assert.rejects(
    recordPayment({
      beneficiaryId: benId,
      amount: 600,
      date: "2026-11-06",
      obligationId: due,
      accountId: accId,
      discount: 500,
    }),
    /more than what's left/
  );
  assert.equal(await db.moneyEntry.count({ where: { obligationId: due } }), before);
  assert.equal(await left(due), 1000);
});

test("a discount needs a loan of this person", async () => {
  const due = await newDue(1000);
  const other = await createBeneficiary({ name: `${TAG} Other` });
  await assert.rejects(
    applyDiscount({ beneficiaryId: other.id, obligationId: due, amount: 10, date: "2026-11-07" }),
    /doesn't belong/
  );
  const allowance = await createObligation({
    beneficiaryId: benId,
    type: "RECURRING",
    amount: 2000,
    frequency: "monthly",
    startDate: "2026-10-01",
  });
  await assert.rejects(
    applyDiscount({
      beneficiaryId: benId,
      obligationId: allowance.id,
      amount: 10,
      date: "2026-11-07",
    }),
    /Only a loan/
  );
  await assert.rejects(
    recordPayment({ beneficiaryId: benId, amount: 100, date: "2026-11-07", discount: 50 }),
    /Pick the loan/
  );
});

test("removing a discount puts the balance back, and the person's total follows", async () => {
  const due = await newDue(800);
  const owed0 = (await getBeneficiaries()).find((b) => b.id === benId)?.outstandingByMe ?? 0;

  const d = await applyDiscount({
    beneficiaryId: benId,
    obligationId: due,
    amount: 300,
    date: "2026-11-08",
  });
  const owed1 = (await getBeneficiaries()).find((b) => b.id === benId)?.outstandingByMe ?? 0;
  assert.equal(owed1, owed0 - 300);

  await assert.rejects(deleteDiscount(`${TAG}-someone-else`, d.id), /not found/);
  await deleteDiscount(benId, d.id);
  assert.equal(await left(due), 800);
});

test("cents that add up exactly leave nothing on the loan", async () => {
  const due = await newDue(1000);
  await recordPayment({
    beneficiaryId: benId,
    amount: 666.66,
    date: "2026-11-09",
    obligationId: due,
    accountId: accId,
    discount: 333.34,
  });
  assert.equal(await left(due), 0);
  await assert.rejects(
    applyDiscount({ beneficiaryId: benId, obligationId: due, amount: 0.01, date: "2026-11-09" }),
    /Nothing is left/
  );
});

test("a debt they owe me can be partly forgiven; list and detail agree", async () => {
  const lent = await createObligation({
    beneficiaryId: benId,
    type: "LOAN",
    direction: "OWED_TO_ME",
    amount: 2000,
    startDate: "2026-10-01",
  });
  await recordPayment({
    beneficiaryId: benId,
    amount: 1500,
    date: "2026-11-10",
    direction: "CREDIT",
    obligationId: lent.id,
    accountId: accId,
    discount: 300,
  });
  assert.equal(await left(lent.id), 200);

  const detail = await getBeneficiaryDetail(benId);
  const row = (await getBeneficiaries()).find((b) => b.id === benId);
  assert.equal(row?.outstandingToMe, detail?.outstandingToMe);
  assert.equal(row?.outstandingByMe, detail?.outstandingByMe);
  assert.equal(detail?.outstandingToMe, 200);
});

test("a payment carrying a discount can't be moved to another loan", async () => {
  const due = await newDue(1000);
  const other = await newDue(1000);
  const entry = await recordPayment({
    beneficiaryId: benId,
    amount: 600,
    date: "2026-11-11",
    obligationId: due,
    accountId: accId,
    discount: 400,
  });
  await assert.rejects(updateEntry(entry.id, { obligationId: other }), /discount given with it/);
  await assert.rejects(updateEntry(entry.id, { beneficiaryId: null }), /discount given with it/);
  // Editing anything else, or "changing" to the same loan, still works.
  await updateEntry(entry.id, { notes: "zz-test note", obligationId: due });
  assert.equal(await left(due), 0);
  assert.equal(await left(other), 1000);
});

test("two discounts at once can't both fit into the same balance", async () => {
  const due = await newDue(500);
  const results = await Promise.allSettled([
    applyDiscount({ beneficiaryId: benId, obligationId: due, amount: 500, date: "2026-11-12" }),
    applyDiscount({ beneficiaryId: benId, obligationId: due, amount: 500, date: "2026-11-12" }),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(await left(due), 0);
});

test("two payments with discounts on one loan at once both go through", async () => {
  const due = await newDue(1000);
  const pay = () =>
    recordPayment({
      beneficiaryId: benId,
      amount: 200,
      date: "2026-11-13",
      obligationId: due,
      accountId: accId,
      discount: 300,
    });
  const results = await Promise.allSettled([pay(), pay()]);
  assert.deepEqual(
    results.map((r) => r.status),
    ["fulfilled", "fulfilled"]
  );
  assert.equal(await left(due), 0);
});
