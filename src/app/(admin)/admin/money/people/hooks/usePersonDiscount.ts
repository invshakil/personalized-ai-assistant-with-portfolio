import { useState } from "react";
import { moneyApi } from "@/lib/api/money";
import { fmt, todayInput } from "../../format";
import type { ObligationDiscountRow, ObligationRow } from "@/types";
import type { DiscountControls, DiscountForm } from "../types";

type OpenConfirm = (
  title: string,
  message: string,
  onConfirm: () => Promise<void>,
  opts?: { confirmLabel?: string; confirmColor?: "error" | "warning" | "success" | "primary" }
) => void;

const blankForm = (): DiscountForm => ({ amount: "", date: todayInput(), notes: "" });

/**
 * Apply or undo a discount on one of the open person's loans. A discount lowers
 * what is left on the loan without any money moving, so it never touches an account.
 */
export function usePersonDiscount(
  beneficiaryId: string | null,
  refresh: () => Promise<void>,
  setError: (message: string | null) => void,
  openConfirm: OpenConfirm
): DiscountControls & { reset: () => void } {
  const [openId, setOpenId] = useState<string | null>(null);
  const [form, setForm] = useState<DiscountForm>(blankForm);
  const [saving, setSaving] = useState(false);

  function reset() {
    setOpenId(null);
    setForm(blankForm());
  }

  function onStart(o: ObligationRow) {
    setOpenId(o.id);
    setForm(blankForm());
    setError(null);
  }

  async function onSave(o: ObligationRow) {
    if (!beneficiaryId) return;
    const amount = parseFloat(form.amount);
    if (!amount || amount <= 0) {
      setError("Discount must be greater than zero");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await moneyApi.applyDiscount(beneficiaryId, {
        obligationId: o.id,
        amount,
        date: form.date,
        notes: form.notes || null,
      });
      reset();
      await refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  function onDelete(d: ObligationDiscountRow) {
    if (!beneficiaryId) return;
    openConfirm(
      "Remove discount",
      `Remove the ${fmt(d.amount)} discount? What is left on the loan goes back up by that much.`,
      async () => {
        try {
          await moneyApi.deleteDiscount(beneficiaryId, d.id);
          await refresh();
        } catch (e: unknown) {
          setError(e instanceof Error ? e.message : "Failed to remove");
        }
      },
      { confirmLabel: "Remove", confirmColor: "error" }
    );
  }

  return {
    openId,
    form,
    saving,
    onStart,
    onCancel: reset,
    onChange: setForm,
    onSave,
    onDelete,
    reset,
  };
}
