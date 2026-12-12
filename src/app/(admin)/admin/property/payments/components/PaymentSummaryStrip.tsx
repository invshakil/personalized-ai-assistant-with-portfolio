import StatStrip from "@/components/admin/StatStrip";
import { fmt } from "../types";

interface PaymentSummaryStripProps {
  totalExpected: number;
  totalCollected: number;
  totalAdvanceApplied: number;
  totalOutstanding: number;
  overdueCount: number;
}

export default function PaymentSummaryStrip({
  totalExpected,
  totalCollected,
  totalAdvanceApplied,
  totalOutstanding,
  overdueCount,
}: PaymentSummaryStripProps) {
  // Collected + Advance Applied + Outstanding == Expected, so the row reads as
  // one sum: what was billed, and how each taka of it was (or wasn't) covered.
  const covered =
    totalExpected > 0
      ? Math.round(((totalCollected + totalAdvanceApplied) / totalExpected) * 100)
      : null;
  return (
    <StatStrip
      items={[
        {
          label: "Expected",
          value: fmt(totalExpected),
          hint: covered != null ? `${covered}% covered` : undefined,
        },
        { label: "Collected", value: fmt(totalCollected), tone: "positive" },
        {
          label: "Advance applied",
          value: fmt(totalAdvanceApplied),
          tone: totalAdvanceApplied > 0 ? "info" : "neutral",
        },
        {
          label: "Outstanding",
          value: fmt(totalOutstanding),
          tone: totalOutstanding > 0 ? "negative" : "neutral",
        },
        {
          label: "Unpaid tenants",
          value: String(overdueCount),
          tone: overdueCount > 0 ? "warning" : "neutral",
        },
      ]}
    />
  );
}
