import { TableCell, TableRow, Typography } from "@mui/material";
import type { CategoryBreakdownRow as Row } from "@/types";
import { fmtCurrency } from "../../format";

interface Props {
  row: Row;
  /** Open the category's entries in the History view. */
  onOpen: (row: Row) => void;
}

const day = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : "—";

/** One category in one currency: entries, first and last date, amount and share. */
export default function CategoryBreakdownRow({ row: r, onOpen }: Props) {
  const income = r.kind === "INCOME";
  const amount = income ? r.income : r.expense;
  return (
    <TableRow
      hover
      onClick={() => onOpen(r)}
      onKeyDown={(e) => {
        if (e.key === "Enter") onOpen(r);
      }}
      tabIndex={0}
      sx={{ cursor: "pointer" }}
      title="Show these entries"
    >
      <TableCell data-label="Category" sx={{ fontWeight: 600 }}>
        {r.name}
        {income && (
          <Typography component="span" variant="caption" color="success.main" sx={{ ml: 1 }}>
            income
          </Typography>
        )}
      </TableCell>
      <TableCell align="right" data-label="Entries">
        {r.count.toLocaleString("en-IN")}
      </TableCell>
      <TableCell data-label="First">{day(r.firstDate)}</TableCell>
      <TableCell data-label="Last">{day(r.lastDate)}</TableCell>
      <TableCell
        align="right"
        data-label="Amount"
        sx={{ fontWeight: 650, color: income ? "success.main" : "text.primary" }}
      >
        {fmtCurrency(amount, r.currency)}
      </TableCell>
      <TableCell align="right" data-label="Share">
        {(r.share * 100).toFixed(1)}%
      </TableCell>
    </TableRow>
  );
}
