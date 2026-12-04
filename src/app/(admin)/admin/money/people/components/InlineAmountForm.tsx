import { Box, Button } from "@mui/material";
import NumberField from "@/components/admin/NumberField";

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  saving: boolean;
  saveLabel: string;
  savingLabel: string;
  onSave: () => void;
  onCancel: () => void;
}

/** One amount box with Save and Cancel, shown inside a loan card. */
export default function InlineAmountForm({
  label,
  value,
  onChange,
  saving,
  saveLabel,
  savingLabel,
  onSave,
  onCancel,
}: Props) {
  return (
    <Box sx={{ display: "flex", gap: 1, mt: 1.5, alignItems: "center" }}>
      <NumberField
        autoFocus
        label={label}
        size="small"
        sx={{ width: 150 }}
        value={value}
        onChange={onChange}
      />
      <Button size="small" variant="contained" onClick={onSave} disabled={saving || !value}>
        {saving ? savingLabel : saveLabel}
      </Button>
      <Button size="small" color="inherit" onClick={onCancel}>
        Cancel
      </Button>
    </Box>
  );
}
