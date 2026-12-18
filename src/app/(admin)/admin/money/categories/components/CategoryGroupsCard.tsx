import NextLink from "next/link";
import { Box, Button, Card, Chip, IconButton, Link, Tooltip, Typography } from "@mui/material";
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { MoneyCategoryGroupRow } from "@/types";

interface Props {
  groups: MoneyCategoryGroupRow[];
  /** Category id → name, for the chips. */
  categoryName: (id: string) => string;
  onAdd: () => void;
  onEdit: (g: MoneyCategoryGroupRow) => void;
  onDelete: (g: MoneyCategoryGroupRow) => void;
}

const SHOWN = 6;

/** The category groups: each with its categories and a link to its entries in the Ledger. */
export default function CategoryGroupsCard({
  groups,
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
      {groups.map((g) => (
        <Box
          key={g.id}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            py: 1,
            borderTop: 1,
            borderColor: "divider",
          }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Link
              component={NextLink}
              href={`/admin/money/entries?group=${g.id}&period=all`}
              underline="hover"
              sx={{ fontWeight: 600 }}
              title="View this group's entries in the Ledger"
            >
              {g.name}
            </Link>
            <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
              {g.categoryIds.length} {g.categoryIds.length === 1 ? "category" : "categories"}
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mt: 0.5 }}>
              {g.categoryIds.slice(0, SHOWN).map((id) => (
                <Chip key={id} size="small" variant="outlined" label={categoryName(id)} />
              ))}
              {g.categoryIds.length > SHOWN && (
                <Chip size="small" label={`+${g.categoryIds.length - SHOWN} more`} />
              )}
            </Box>
          </Box>
          <Tooltip title="Edit group">
            <IconButton size="small" aria-label={`Edit ${g.name}`} onClick={() => onEdit(g)}>
              <Pencil size={14} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete group">
            <IconButton
              size="small"
              color="error"
              aria-label={`Delete ${g.name}`}
              onClick={() => onDelete(g)}
            >
              <Trash2 size={14} />
            </IconButton>
          </Tooltip>
        </Box>
      ))}
    </Card>
  );
}
