import { useState } from "react";
import { moneyApi } from "@/lib/api/money";
import { useFormDefaults } from "@/hooks/useFormDefaults";
import { pairValidValues, rememberAccountPair, seedAccountPair } from "@/lib/accountPicker";
import { todayInput } from "../../format";
import type { MoneyAccountRow } from "@/types";
import type { PaymentForm } from "../types";

const BLANK_PAYMENT: PaymentForm = {
  amount: "",
  date: todayInput(),
  accountTypeId: "",
  accountId: "",
  obligationId: "",
  direction: "DEBIT",
  fee: "",
  discount: "",
};

/** The "Record a payment" form: a ledger entry, plus an optional discount on the chosen loan. */
export function usePersonPayment(
  accounts: MoneyAccountRow[],
  beneficiaryId: string | null,
  refresh: () => Promise<void>,
  setError: (message: string | null) => void
) {
  const [payForm, setPayForm] = useState<PaymentForm>(BLANK_PAYMENT);
  const [paySaving, setPaySaving] = useState(false);

  const defaults = useFormDefaults("money.personPayment");
  /** A stored default is dropped if the account (or its type) is no longer selectable. */
  const blankPayment = (): PaymentForm => {
    const pair = seedAccountPair(accounts, defaults.seed(pairValidValues(accounts)));
    return {
      ...BLANK_PAYMENT,
      date: todayInput(),
      accountTypeId: pair.typeId,
      accountId: pair.accountId,
    };
  };

  function resetPayment() {
    setPayForm(blankPayment());
  }

  async function recordPayment() {
    if (!beneficiaryId) return;
    const discount = payForm.discount === "" ? 0 : parseFloat(payForm.discount);
    if (discount > 0 && !payForm.obligationId) {
      setError("Pick the loan the discount comes off");
      return;
    }
    setPaySaving(true);
    setError(null);
    try {
      await moneyApi.recordPayment(beneficiaryId, {
        amount: parseFloat(payForm.amount),
        date: payForm.date,
        accountId: payForm.accountId || null,
        obligationId: payForm.obligationId || null,
        direction: payForm.direction,
        fee: payForm.fee === "" ? undefined : parseFloat(payForm.fee),
        discount: discount > 0 ? discount : null,
      });
      defaults.remember(
        rememberAccountPair({ typeId: payForm.accountTypeId, accountId: payForm.accountId })
      );
      resetPayment();
      await refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setPaySaving(false);
    }
  }

  return { payForm, setPayForm, paySaving, recordPayment, resetPayment };
}
