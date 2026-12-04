// Form and control shapes shared by the People hooks and components.
import type {
  ObligationDirection,
  ObligationDiscountRow,
  ObligationRow,
  ObligationType,
} from "@/types";

export type ObligationForm = {
  type: ObligationType;
  direction: ObligationDirection;
  amount: string;
  frequency: string;
  startDate: string;
  notes: string;
};

export type PaymentForm = {
  amount: string;
  date: string;
  accountTypeId: string; // filter only
  accountId: string;
  obligationId: string;
  direction: "DEBIT" | "CREDIT";
  /** Fee the account charges on top (৳) — booked as a linked expense. */
  fee: string;
  /** Discount on the chosen loan, given with this payment (৳). No money moves for it. */
  discount: string;
};

export type DiscountForm = {
  amount: string;
  date: string;
  notes: string;
};

/** Everything the drawer needs to apply or undo a loan discount. */
export interface DiscountControls {
  /** The loan whose discount form is open, if any. */
  openId: string | null;
  form: DiscountForm;
  saving: boolean;
  onStart: (o: ObligationRow) => void;
  onCancel: () => void;
  onChange: (form: DiscountForm) => void;
  onSave: (o: ObligationRow) => void;
  onDelete: (d: ObligationDiscountRow) => void;
}
