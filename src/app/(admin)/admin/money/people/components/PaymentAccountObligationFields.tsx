import { FormControl, InputLabel, MenuItem, Select } from "@mui/material";
import NumberField from "@/components/admin/NumberField";
import AccountTypeAccountSelect from "@/components/admin/AccountTypeAccountSelect";
import type { AccountSelection } from "@/lib/accountPicker";
import { fmt } from "../../format";
import type { MoneyAccountRow, ObligationRow } from "@/types";

interface Props {
  account: AccountSelection;
  obligationId: string;
  accounts: MoneyAccountRow[];
  obligations: ObligationRow[];
  onAccountChange: (sel: AccountSelection) => void;
  onObligationChange: (obligationId: string) => void;
  /** Discount on the chosen loan, given with the payment. Shown only once a loan is picked. */
  discount: string;
  onDiscountChange: (discount: string) => void;
}

export default function PaymentAccountObligationFields({
  account,
  obligationId,
  accounts,
  obligations,
  onAccountChange,
  onObligationChange,
  discount,
  onDiscountChange,
}: Props) {
  const loan = obligations.find((o) => o.id === obligationId && o.type === "LOAN");
  return (
    <>
      <AccountTypeAccountSelect
        accounts={accounts}
        value={account}
        onChange={onAccountChange}
        optional
        sx={{ flexBasis: "100%" }}
      />
      <FormControl size="small" sx={{ minWidth: 150 }}>
        <InputLabel>Against loan</InputLabel>
        <Select
          label="Against loan"
          value={obligationId}
          onChange={(e) => onObligationChange(e.target.value)}
        >
          <MenuItem value="">— none —</MenuItem>
          {obligations.map((o) => (
            <MenuItem key={o.id} value={o.id}>
              {o.type === "LOAN" ? "Loan" : "Recurring"} · {fmt(o.amount)}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      {loan && (
        <NumberField
          label="Discount (৳)"
          size="small"
          min={0}
          sx={{ width: 150 }}
          value={discount}
          onChange={onDiscountChange}
          helperText={`${fmt(loan.outstanding)} left before this payment`}
        />
      )}
    </>
  );
}
