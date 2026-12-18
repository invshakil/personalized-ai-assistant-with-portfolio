import { Alert, Box, Button, Drawer, TextField, Typography } from "@mui/material";
import MultiSearchableSelect from "@/components/admin/MultiSearchableSelect";
import type { SelectOption } from "@/components/admin/SearchableSelect";
import type { GroupForm } from "../hooks/useCategoryGroups";

interface Props {
  open: boolean;
  editing: boolean;
  form: GroupForm;
  categoryOptions: SelectOption[];
  saving: boolean;
  error: string | null;
  onChange: (updater: (f: GroupForm) => GroupForm) => void;
  onClose: () => void;
  onSave: () => void;
}

/** Add or edit a group: its name and the categories in it. */
export default function CategoryGroupDrawer({
  open,
  editing,
  form,
  categoryOptions,
  saving,
  error,
  onChange,
  onClose,
  onSave,
}: Props) {
  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{ paper: { sx: { width: { xs: "100%", sm: 460 } } } }}
    >
      <Box sx={{ width: "100%", p: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
          {editing ? "Edit group" : "Add group"}
        </Typography>
        <TextField
          label="Name"
          size="small"
          fullWidth
          value={form.name}
          onChange={(e) => onChange((f) => ({ ...f, name: e.target.value }))}
          slotProps={{ htmlInput: { maxLength: 80 } }}
          sx={{ mb: 2 }}
        />
        <MultiSearchableSelect
          label="Categories"
          value={form.categoryIds}
          options={categoryOptions}
          limitTags={8}
          onChange={(ids) => onChange((f) => ({ ...f, categoryIds: ids }))}
          sx={{ mb: 1 }}
        />
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 2 }}>
          A category can be in any number of groups. Income and expense categories can share one.
        </Typography>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        <Button
          variant="contained"
          fullWidth
          onClick={onSave}
          disabled={saving || !form.name.trim()}
        >
          {saving ? "Saving…" : editing ? "Save changes" : "Add group"}
        </Button>
      </Box>
    </Drawer>
  );
}
