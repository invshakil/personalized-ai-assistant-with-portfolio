import NextLink from "next/link";
import { Box, IconButton, Tooltip } from "@mui/material";
import { ArrowLeftRight, Pencil, PiggyBank, Pin, PinOff, Trash2 } from "lucide-react";
import type { MoneyAccountRow } from "@/types";

interface Props {
  account: MoneyAccountRow;
  onEdit: (a: MoneyAccountRow) => void;
  onDelete: (a: MoneyAccountRow) => void;
  onTransfer: (a: MoneyAccountRow) => void;
  onTogglePin: (a: MoneyAccountRow) => void;
  pinning: boolean;
}

export default function AccountRowActions({
  account: a,
  onEdit,
  onDelete,
  onTransfer,
  onTogglePin,
  pinning,
}: Props) {
  return (
    <Box sx={{ display: "flex" }} onClick={(e) => e.stopPropagation()}>
      <Tooltip title={a.isPinned ? "Unpin" : "Pin to the top of every account list"}>
        <span>
          <IconButton
            size="small"
            aria-label={a.isPinned ? `Unpin ${a.name}` : `Pin ${a.name}`}
            aria-pressed={a.isPinned}
            disabled={pinning}
            onClick={() => onTogglePin(a)}
            sx={{ color: a.isPinned ? "primary.main" : undefined }}
          >
            {a.isPinned ? <PinOff size={14} /> : <Pin size={14} />}
          </IconButton>
        </span>
      </Tooltip>
      <Tooltip title="Deposit">
        <IconButton size="small" component={NextLink} href={`/admin/money/entries?deposit=${a.id}`}>
          <PiggyBank size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip title="Transfer from this account">
        <IconButton size="small" onClick={() => onTransfer(a)}>
          <ArrowLeftRight size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip title="Edit">
        <IconButton size="small" onClick={() => onEdit(a)}>
          <Pencil size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip title="Delete">
        <IconButton size="small" color="error" onClick={() => onDelete(a)}>
          <Trash2 size={14} />
        </IconButton>
      </Tooltip>
    </Box>
  );
}
