import {
  Box,
  Card,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { mobileCardTableSx } from "@/lib/mobileTableSx";
import type { CategoryBreakdownRow as Row, CategoryBreakdownSection as Section } from "@/types";
import { fmtCurrency } from "../../format";
import CategoryBreakdownRow from "./CategoryBreakdownRow";

interface Props {
  section: Section;
  /** Open the category's entries in the History view. */
  onOpenCategory: (row: Row) => void;
}

/** One group's categories with their totals, entry counts, dates and share, and its subtotal. */
export default function CategoryBreakdownSection({ section, onOpenCategory }: Props) {
  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
        {section.name}
      </Typography>
      <TableContainer component={Card}>
        <Table size="small" sx={mobileCardTableSx}>
          <TableHead>
            <TableRow>
              <TableCell>Category</TableCell>
              <TableCell align="right">Entries</TableCell>
              <TableCell>First</TableCell>
              <TableCell>Last</TableCell>
              <TableCell align="right">Amount</TableCell>
              <TableCell align="right">Share</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {section.rows.map((r) => (
              <CategoryBreakdownRow
                key={`${r.categoryId}|${r.currency}`}
                row={r}
                onOpen={onOpenCategory}
              />
            ))}
            {section.totalsByCurrency.map((t) => (
              <TableRow key={t.currency} sx={{ "& td": { fontWeight: 700 } }}>
                <TableCell data-label="Subtotal" colSpan={4}>
                  Subtotal{section.totalsByCurrency.length > 1 ? ` · ${t.currency}` : ""}
                </TableCell>
                <TableCell align="right" data-label="Amount">
                  {t.expense > 0 && `−${fmtCurrency(t.expense, t.currency)}`}
                  {t.expense > 0 && t.income > 0 && " / "}
                  {t.income > 0 && `+${fmtCurrency(t.income, t.currency)}`}
                </TableCell>
                <TableCell />
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
