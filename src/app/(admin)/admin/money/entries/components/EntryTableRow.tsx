import { Chip, TableCell, TableRow, Typography } from "@mui/material";
import StatusPill from "@/components/admin/StatusPill";
import type { Tone } from "@/components/admin/dashboard/tone";
import type { MoneyEntryRow } from "@/types";
import { fmtDate, DIRECTION_LABEL } from "../../format";
import EntryAmountCell, { amountColor } from "./EntryAmountCell";
import EntryCategoryCell from "./EntryCategoryCell";
import EntryRowActions from "./EntryRowActions";

interface EntryTableRowProps {
  entry: MoneyEntryRow;
  accountName: (id: string | null) => string;
  onEdit: (e: MoneyEntryRow) => void;
  onDelete: (id: string) => void;
  onTypeClick: (direction: MoneyEntryRow["direction"]) => void;
  onCategoryClick: (categoryId: string) => void;
  onAccountClick: (accountId: string) => void;
}

const DIR_TONE: Record<MoneyEntryRow["direction"], Tone> = {
  CREDIT: "positive",
  DEBIT: "warning",
  TRANSFER: "info",
};

export default function EntryTableRow({
  entry: e,
  accountName,
  onEdit,
  onDelete,
  onTypeClick,
  onCategoryClick,
  onAccountClick,
}: EntryTableRowProps) {
  return (
    <TableRow hover>
      <TableCell data-label="Date" sx={{ whiteSpace: "nowrap", color: "text.secondary" }}>
        {fmtDate(e.date)}
      </TableCell>
      <TableCell data-label="Type">
        <StatusPill
          label={DIRECTION_LABEL[e.direction]}
          tone={DIR_TONE[e.direction]}
          title={`Show only ${DIRECTION_LABEL[e.direction].toLowerCase()}`}
          onClick={() => onTypeClick(e.direction)}
        />
      </TableCell>
      <TableCell data-label="Category">
        <EntryCategoryCell entry={e} accountName={accountName} onCategoryClick={onCategoryClick} />
      </TableCell>
      <TableCell data-label="Account">
        {e.direction === "TRANSFER" || !e.accountId ? (
          "—"
        ) : (
          <>
            <Chip
              size="small"
              label={accountName(e.accountId)}
              variant="outlined"
              clickable
              onClick={() => onAccountClick(e.accountId!)}
            />
            {e.accountTypeName && (
              <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                {e.accountTypeName}
              </Typography>
            )}
          </>
        )}
      </TableCell>
      <TableCell
        align="right"
        data-label="Amount"
        sx={{ fontWeight: 600, whiteSpace: "nowrap", color: amountColor(e.direction) }}
      >
        <EntryAmountCell entry={e} />
      </TableCell>
      <TableCell data-label="Description">
        <Typography variant="caption" color="text.secondary">
          {e.description ?? "—"}
        </Typography>
      </TableCell>
      <TableCell data-label="Actions">
        <EntryRowActions entry={e} onEdit={onEdit} onDelete={onDelete} />
      </TableCell>
    </TableRow>
  );
}
