import NextLink from "next/link";
import { Box, Chip, IconButton, Link, Tooltip, Typography } from "@mui/material";
import { Pencil, Trash2 } from "lucide-react";
import type { MoneyCategoryGroupRow } from "@/types";

interface Props {
  group: MoneyCategoryGroupRow;
  categoryName: (id: string) => string;
  onEdit: (g: MoneyCategoryGroupRow) => void;
  onDelete: (g: MoneyCategoryGroupRow) => void;
}

/** Chips shown before "+N more". */
const SHOWN = 6;

/** One group: its name (a link to its Ledger entries), its categories, and edit/delete. */
export default function CategoryGroupItem({ group: g, categoryName, onEdit, onDelete }: Props) {
  return (
    <Box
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
  );
}
