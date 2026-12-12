import type { Tone } from "@/components/admin/dashboard/tone";

/** How each payment status reads: a soft pill in this tone, with this label. */
export const STATUS_PILL: Record<string, { tone: Tone; label: string }> = {
  PAID: { tone: "positive", label: "Paid" },
  PARTIAL: { tone: "warning", label: "Partial" },
  PENDING: { tone: "neutral", label: "Pending" },
  OVERDUE: { tone: "negative", label: "Overdue" },
};

export function fmt(n: number) {
  return `৳${n.toLocaleString()}`;
}

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export interface EditPaymentState {
  id: string;
  tenantName: string;
  rentDue: string;
  notes: string;
}

export interface EditTxState {
  id: string;
  paymentId: string;
}
