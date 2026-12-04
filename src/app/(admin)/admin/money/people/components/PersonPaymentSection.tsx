import { Alert, Box, Button, Typography } from "@mui/material";
import { FileDown } from "lucide-react";
import type { MoneyAccountRow, MoneyEntryRow, ObligationDiscountRow, ObligationRow } from "@/types";
import RecordPaymentForm from "./RecordPaymentForm";
import PaymentHistoryTable from "./PaymentHistoryTable";
import type { PaymentForm } from "../types";

interface Props {
  accounts: MoneyAccountRow[];
  obligations: ObligationRow[];
  payForm: PaymentForm;
  onPayFormChange: (form: PaymentForm) => void;
  paySaving: boolean;
  onRecordPayment: () => void;
  detailError: string | null;
  payments: MoneyEntryRow[];
  discounts: ObligationDiscountRow[];
  onDeleteDiscount: (d: ObligationDiscountRow) => void;
  /** Where the payment statement PDF downloads from. */
  statementUrl: string;
  onClose: () => void;
}

export default function PersonPaymentSection({
  accounts,
  obligations,
  payForm,
  onPayFormChange,
  paySaving,
  onRecordPayment,
  detailError,
  payments,
  discounts,
  onDeleteDiscount,
  statementUrl,
  onClose,
}: Props) {
  return (
    <>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
        Record a payment
      </Typography>
      <RecordPaymentForm
        form={payForm}
        onChange={onPayFormChange}
        accounts={accounts}
        obligations={obligations}
        saving={paySaving}
        onSave={onRecordPayment}
      />

      {detailError && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {detailError}
        </Alert>
      )}

      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mt: 3,
          mb: 1,
        }}
      >
        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
          Payment history
        </Typography>
        <Button
          size="small"
          startIcon={<FileDown size={15} />}
          href={statementUrl}
          target="_blank"
          rel="noopener"
          disabled={payments.length === 0 && discounts.length === 0}
        >
          Download PDF
        </Button>
      </Box>
      <PaymentHistoryTable
        payments={payments}
        discounts={discounts}
        onDeleteDiscount={onDeleteDiscount}
      />

      <Button sx={{ mt: 3 }} fullWidth onClick={onClose}>
        Close
      </Button>
    </>
  );
}
