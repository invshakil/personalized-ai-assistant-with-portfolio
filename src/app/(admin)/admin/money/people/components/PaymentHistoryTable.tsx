import {
  Card,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from "@mui/material";
import { Undo2 } from "lucide-react";
import { fmt, fmtDate } from "../../format";
import type { MoneyEntryRow, ObligationDiscountRow } from "@/types";

interface Props {
  payments: MoneyEntryRow[];
  discounts: ObligationDiscountRow[];
  onDeleteDiscount: (d: ObligationDiscountRow) => void;
}

type HistoryRow =
  | { kind: "payment"; date: string; payment: MoneyEntryRow }
  | { kind: "discount"; date: string; discount: ObligationDiscountRow };

const COLOR = { DEBIT: "error.main", CREDIT: "success.main", discount: "info.main" } as const;

export default function PaymentHistoryTable({ payments, discounts, onDeleteDiscount }: Props) {
  const rows: HistoryRow[] = [
    ...payments.map((p) => ({ kind: "payment" as const, date: p.date, payment: p })),
    ...discounts.map((d) => ({ kind: "discount" as const, date: d.date, discount: d })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  if (rows.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No payments recorded.
      </Typography>
    );
  }

  return (
    <TableContainer component={Card} sx={{ bgcolor: "background.paper" }}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
            <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
            <TableCell align="right" sx={{ fontWeight: 700 }}>
              Amount
            </TableCell>
            <TableCell sx={{ width: 40 }} />
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r) =>
            r.kind === "payment" ? (
              <TableRow key={r.payment.id}>
                <TableCell>{fmtDate(r.date)}</TableCell>
                <TableCell>{r.payment.direction === "DEBIT" ? "I paid" : "They paid"}</TableCell>
                <TableCell
                  align="right"
                  sx={{
                    fontWeight: 600,
                    color: COLOR[r.payment.direction === "DEBIT" ? "DEBIT" : "CREDIT"],
                  }}
                >
                  {fmt(r.payment.amount)}
                </TableCell>
                <TableCell />
              </TableRow>
            ) : (
              <TableRow key={r.discount.id}>
                <TableCell>{fmtDate(r.date)}</TableCell>
                <TableCell>Discount{r.discount.notes ? ` · ${r.discount.notes}` : ""}</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600, color: COLOR.discount }}>
                  {fmt(r.discount.amount)}
                </TableCell>
                <TableCell padding="none">
                  <Tooltip title="Remove discount">
                    <IconButton size="small" onClick={() => onDeleteDiscount(r.discount)}>
                      <Undo2 size={14} />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            )
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
