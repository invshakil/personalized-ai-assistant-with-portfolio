import { Box, Button, TextField, Typography } from "@mui/material";
import NumberField from "@/components/admin/NumberField";
import { fmt } from "../../format";
import type { ObligationRow } from "@/types";
import type { DiscountControls } from "../types";

interface Props {
  obligation: ObligationRow;
  discount: DiscountControls;
}

/** Take part of a loan's balance off without any money moving. */
export default function ObligationDiscountForm({ obligation: o, discount }: Props) {
  const { form, onChange, saving } = discount;
  return (
    <Box sx={{ mt: 1.5 }}>
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
        A discount lowers what is left without any money moving. {fmt(o.outstanding)} is left.
      </Typography>
      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center" }}>
        <NumberField
          autoFocus
          label="Discount (৳)"
          size="small"
          min={0}
          sx={{ width: 140 }}
          value={form.amount}
          onChange={(v) => onChange({ ...form, amount: v })}
        />
        <Button size="small" onClick={() => onChange({ ...form, amount: String(o.outstanding) })}>
          All of it
        </Button>
        <TextField
          label="Date"
          type="date"
          size="small"
          sx={{ width: 150 }}
          value={form.date}
          onChange={(e) => onChange({ ...form, date: e.target.value })}
        />
        <TextField
          label="Note"
          size="small"
          sx={{ flex: 1, minWidth: 140 }}
          value={form.notes}
          onChange={(e) => onChange({ ...form, notes: e.target.value })}
        />
      </Box>
      <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
        <Button
          size="small"
          variant="contained"
          onClick={() => discount.onSave(o)}
          disabled={saving || !form.amount}
        >
          {saving ? "Saving…" : "Apply discount"}
        </Button>
        <Button size="small" color="inherit" onClick={discount.onCancel}>
          Cancel
        </Button>
      </Box>
    </Box>
  );
}
