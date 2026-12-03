// A person's payment statement and the discount rules. Pure — no database.
import { test } from "node:test";
import assert from "node:assert/strict";
import { personStatementLines, personStatementTotals } from "@/services/money/personStatement";
import { discountProblem, loanOutstanding } from "@/services/money/discounts";
import type { MoneyEntryRow, ObligationDiscountRow, ObligationRow } from "@/types";

function payment(over: Partial<MoneyEntryRow>): MoneyEntryRow {
  return {
    id: "p",
    date: "2026-11-04T00:00:00.000Z",
    direction: "DEBIT",
    amount: 0,
    currency: "BDT",
    toAmount: null,
    fxRate: 1,
    categoryId: null,
    categoryName: "Payments to People",
    categoryKind: "EXPENSE",
    accountId: null,
    accountName: null,
    accountType: null,
    accountTypeName: null,
    transferAccountId: null,
    transferAccountName: null,
    beneficiaryId: "b",
    beneficiaryName: "zz-test-shop",
    obligationId: null,
    description: null,
    notes: null,
    method: null,
    source: "MANUAL",
    tripId: null,
    tripCategory: null,
    fee: 0,
    feeForEntryId: null,
    ...over,
  };
}

const LOAN: ObligationRow = {
  id: "loan1",
  beneficiaryId: "b",
  type: "LOAN",
  direction: "OWED_BY_ME",
  amount: 1000,
  frequency: null,
  startDate: "2026-10-01T00:00:00.000Z",
  endDate: null,
  status: "ACTIVE",
  notes: null,
  totalPaid: 500,
  totalDiscounted: 500,
  outstanding: 0,
};

const DISCOUNT: ObligationDiscountRow = {
  id: "d1",
  obligationId: "loan1",
  amount: 500,
  date: "2026-11-04T00:00:00.000Z",
  notes: "closing the tab",
  paymentEntryId: "p1",
};

// Newest first, as the detail endpoint returns them.
const DETAIL = {
  obligations: [LOAN],
  payments: [
    payment({
      id: "p1",
      amount: 500,
      obligationId: "loan1",
      accountName: "Cash",
      date: "2026-11-04T00:00:00.000Z",
    }),
    payment({ id: "p0", amount: 200, direction: "CREDIT", date: "2026-10-15T00:00:00.000Z" }),
    payment({ id: "p2", amount: 10, currency: "USD", date: "2026-09-01T00:00:00.000Z" }),
  ],
  discounts: [DISCOUNT],
  outstandingByMe: 0,
  outstandingToMe: 0,
};

test("statement lines are oldest first, a payment before its same-day discount", () => {
  const lines = personStatementLines(DETAIL);
  assert.deepEqual(
    lines.map((l) => [l.date.slice(0, 10), l.kind, l.amount]),
    [
      ["2026-09-01", "PAID", 10],
      ["2026-10-15", "RECEIVED", 200],
      ["2026-11-04", "PAID", 500],
      ["2026-11-04", "DISCOUNT", 500],
    ]
  );
});

test("statement details name the loan and carry the note", () => {
  const lines = personStatementLines(DETAIL);
  assert.equal(lines[2].details, "Due from 2026-10-01");
  assert.equal(lines[2].account, "Cash");
  assert.equal(lines[3].details, "Due from 2026-10-01 · closing the tab");
  assert.equal(lines[3].account, null);
  assert.equal(lines[0].details, "—");
});

test("statement totals keep currencies apart and add up discounts", () => {
  const t = personStatementTotals(personStatementLines(DETAIL), DETAIL);
  assert.deepEqual(t.paid, [
    { currency: "BDT", amount: 500 },
    { currency: "USD", amount: 10 },
  ]);
  assert.deepEqual(t.received, [{ currency: "BDT", amount: 200 }]);
  assert.equal(t.discounted, 500);
  assert.equal(t.stillOwedByMe, 0);
});

test("transfers never appear on a person's statement", () => {
  const lines = personStatementLines({
    obligations: [],
    discounts: [],
    payments: [payment({ direction: "TRANSFER", amount: 99 })],
  });
  assert.equal(lines.length, 0);
});

test("a loan's balance is principal minus repayments minus discounts", () => {
  assert.equal(loanOutstanding(1000, 500, 500), 0);
  assert.equal(loanOutstanding(1000, 500, 0), 500);
  assert.equal(loanOutstanding(1000, 1200, 0), -200);
});

test("a discount must be positive and no more than what is left", () => {
  assert.equal(discountProblem(500, 500), null);
  assert.equal(discountProblem(499.995, 500), null);
  assert.match(discountProblem(0, 500) ?? "", /greater than zero/);
  assert.match(discountProblem(-5, 500) ?? "", /greater than zero/);
  assert.match(discountProblem(Number.NaN, 500) ?? "", /greater than zero/);
  assert.match(discountProblem(501, 500) ?? "", /more than what's left/);
  assert.match(discountProblem(1, 0) ?? "", /Nothing is left/);
  assert.match(discountProblem(1, -200) ?? "", /Nothing is left/);
});

test("a balance is rounded to the paisa, so a full discount leaves exactly 0", () => {
  assert.equal(loanOutstanding(1000, 666.66, 333.34), 0);
  assert.equal(loanOutstanding(1000, 700.3, 0), 299.7);
});

test("same-day payments keep the order they were entered in", () => {
  // Newest first, as getEntries returns them: p2 was entered after p1.
  const lines = personStatementLines({
    obligations: [],
    discounts: [],
    payments: [
      payment({ id: "p2", amount: 20, date: "2026-11-04T00:00:00.000Z" }),
      payment({ id: "p1", amount: 10, date: "2026-11-04T00:00:00.000Z" }),
    ],
  });
  assert.deepEqual(
    lines.map((l) => l.amount),
    [10, 20]
  );
});

test("a discount on money they owe me is 'forgiven', totalled apart from discounts", () => {
  const lent: ObligationRow = { ...LOAN, id: "lent1", direction: "OWED_TO_ME" };
  const detail = {
    obligations: [LOAN, lent],
    payments: [],
    discounts: [
      { ...DISCOUNT, id: "d2", obligationId: "lent1", amount: 300 },
      { ...DISCOUNT, id: "d1", amount: 500 },
    ],
    outstandingByMe: 0,
    outstandingToMe: 700,
  };
  const lines = personStatementLines(detail);
  assert.deepEqual(lines.map((l) => l.kind).sort(), ["DISCOUNT", "FORGIVEN"]);
  assert.equal(
    lines.find((l) => l.kind === "FORGIVEN")?.details,
    "Loan from 2026-10-01 · closing the tab"
  );
  const t = personStatementTotals(lines, detail);
  assert.equal(t.discounted, 500);
  assert.equal(t.forgiven, 300);
  assert.equal(t.stillOwedToMe, 700);
});
