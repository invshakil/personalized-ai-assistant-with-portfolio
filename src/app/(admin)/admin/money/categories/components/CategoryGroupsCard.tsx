import { Alert, Box, Button, Card, Typography } from "@mui/material";
import { Plus } from "lucide-react";
import CategoryGroupItem from "./CategoryGroupItem";
import type { MoneyCategoryGroupRow } from "@/types";

interface Props {
  groups: MoneyCategoryGroupRow[];
  error: string | null;
  /** Category id → name, for the chips. */
  categoryName: (id: string) => string;
  onAdd: () => void;
  onEdit: (g: MoneyCategoryGroupRow) => void;
  onDelete: (g: MoneyCategoryGroupRow) => void;
}

/** The category groups: each with its categories and a link to its entries in the Ledger. */
export default function CategoryGroupsCard({
  groups,
  error,
  categoryName,
  onAdd,
  onEdit,
  onDelete,
}: Props) {
  return (
    <Card sx={{ p: 2, mb: 2 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: groups.length ? 1.5 : 0 }}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            Groups
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Named sets of categories. Filter the Ledger by a group in one pick.
          </Typography>
        </Box>
        <Button size="small" variant="outlined" startIcon={<Plus size={14} />} onClick={onAdd}>
          Add group
        </Button>
      </Box>
      {error && (
        <Alert severity="error" sx={{ mt: 1.5 }}>
          {error}
        </Alert>
      )}
      {groups.map((g) => (
        <CategoryGroupItem
          key={g.id}
          group={g}
          categoryName={categoryName}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </Card>
  );
}
