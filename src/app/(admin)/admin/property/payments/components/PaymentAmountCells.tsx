import { TableCell, Typography } from "@mui/material";
import type { PaymentWithTenant } from "@/types";
import { fmt } from "../types";

/** A payment's four money columns, right-aligned so the figures line up. */
export default function PaymentAmountCells({ payment: p }: { payment: PaymentWithTenant }) {
  return (
    <>
      <TableCell align="right" data-label="Rent Due" sx={{ whiteSpace: "nowrap" }}>
        {fmt(p.rentDue)}
      </TableCell>
      <TableCell align="right" data-label="Cash Paid" sx={{ whiteSpace: "nowrap" }}>
        {fmt(p.amountPaid)}
      </TableCell>
      <TableCell align="right" data-label="Advance" sx={{ whiteSpace: "nowrap" }}>
        {p.advanceApplied > 0 ? (
          <Typography variant="body2" color="primary.main" sx={{ fontWeight: 600 }}>
            {fmt(p.advanceApplied)}
          </Typography>
        ) : (
          "—"
        )}
      </TableCell>
      <TableCell align="right" data-label="Balance" sx={{ whiteSpace: "nowrap" }}>
        <Typography
          variant="body2"
          sx={{ fontWeight: 600 }}
          color={p.balance > 0 ? "error.main" : "text.secondary"}
        >
          {fmt(p.balance)}
        </Typography>
      </TableCell>
    </>
  );
}
