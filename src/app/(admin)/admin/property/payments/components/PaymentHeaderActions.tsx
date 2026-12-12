import { Button } from "@mui/material";
import { Download, RefreshCw } from "lucide-react";

interface PaymentHeaderActionsProps {
  month: number | "all";
  year: number;
  isAllMonths: boolean;
  generating: boolean;
  hasPayments: boolean;
  onRegenerate: () => void;
}

/** The page's month-wide actions: rebuild the month's bills, and download them all. */
export default function PaymentHeaderActions({
  month,
  year,
  isAllMonths,
  generating,
  hasPayments,
  onRegenerate,
}: PaymentHeaderActionsProps) {
  return (
    <>
      {!isAllMonths && (
        <Button
          variant="outlined"
          startIcon={<RefreshCw size={15} />}
          onClick={onRegenerate}
          disabled={generating}
        >
          {generating ? "Generating…" : "Re-Generate Month"}
        </Button>
      )}
      <Button
        variant="outlined"
        startIcon={<Download size={16} />}
        disabled={!hasPayments || isAllMonths}
        onClick={() =>
          window.open(
            `/api/admin/property/payments/pdf?month=${month}&year=${year}`,
            "_blank",
            "noopener"
          )
        }
      >
        Download all
      </Button>
    </>
  );
}
