import { Box, Button, FormControl, InputLabel, MenuItem, Select, TextField } from "@mui/material";
import { HandCoins } from "lucide-react";
import type { MoneyAccountRow, ObligationRow } from "@/types";
import PaymentAccountObligationFields from "./PaymentAccountObligationFields";
import NumberField from "@/components/admin/NumberField";
import type { PaymentForm } from "../types";

interface Props {
  form: PaymentForm;
  onChange: (form: PaymentForm) => void;
  accounts: MoneyAccountRow[];
  obligations: ObligationRow[];
  saving: boolean;
  onSave: () => void;
}

export default function RecordPaymentForm({
  form,
  onChange,
  accounts,
  obligations,
  saving,
  onSave,
}: Props) {
  return (
    <>
      <Box sx={{ display: "flex", gap: 1, mb: 1, flexWrap: "wrap" }}>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel>Direction</InputLabel>
          <Select
            label="Direction"
            value={form.direction}
            onChange={(e) => onChange({ ...form, direction: e.target.value as "DEBIT" | "CREDIT" })}
          >
            <MenuItem value="DEBIT">I paid them</MenuItem>
            <MenuItem value="CREDIT">They paid me</MenuItem>
          </Select>
        </FormControl>
        <NumberField
          label="Amount (৳)"
          size="small"
          sx={{ width: 130 }}
          value={form.amount}
          onChange={(v) => onChange({ ...form, amount: v })}
        />
        <NumberField
          label="Fee (৳)"
          size="small"
          min={0}
          sx={{ width: 110 }}
          value={form.fee}
          onChange={(v) => onChange({ ...form, fee: v })}
        />
        <TextField
          label="Date"
          type="date"
          size="small"
          sx={{ width: 150 }}
          value={form.date}
          onChange={(e) => onChange({ ...form, date: e.target.value })}
        />
        <PaymentAccountObligationFields
          account={{ typeId: form.accountTypeId, accountId: form.accountId }}
          obligationId={form.obligationId}
          accounts={accounts}
          obligations={obligations}
          onAccountChange={(sel) =>
            onChange({ ...form, accountTypeId: sel.typeId, accountId: sel.accountId })
          }
          onObligationChange={(obligationId) => {
            // Only a loan takes a discount: drop a typed one when the choice isn't a loan.
            const isLoan = obligations.some((o) => o.id === obligationId && o.type === "LOAN");
            onChange({ ...form, obligationId, discount: isLoan ? form.discount : "" });
          }}
          discount={form.discount}
          onDiscountChange={(discount) => onChange({ ...form, discount })}
        />
      </Box>
      <Button
        size="small"
        variant="contained"
        startIcon={<HandCoins size={15} />}
        onClick={onSave}
        disabled={saving || !form.amount}
      >
        {saving ? "Saving…" : "Record payment"}
      </Button>
    </>
  );
}
