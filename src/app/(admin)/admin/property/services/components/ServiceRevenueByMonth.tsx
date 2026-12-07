import {
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { mobileCardTableSx } from "@/lib/mobileTableSx";
import type { ServiceRevenueReport } from "@/types";
import { fmt } from "../types";

const monthLabel = (key: string) => {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleString("en-GB", { month: "short", year: "numeric" });
};

/** One row per month, one column per service that billed anything, newest month first. */
export default function ServiceRevenueByMonth({ report }: { report: ServiceRevenueReport }) {
  const columns = report.services.filter((s) => s.total > 0);
  if (columns.length === 0 || report.months.length === 0) return null;
  const rows = report.months.map((key, i) => ({
    key,
    amounts: columns.map((s) => s.byMonth[i]),
    total: columns.reduce((sum, s) => sum + s.byMonth[i], 0),
  }));

  return (
    <Card sx={{ bgcolor: "background.paper" }}>
      <CardContent>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
          Billed by month
        </Typography>
        <TableContainer sx={{ maxHeight: 480 }}>
          <Table size="small" stickyHeader sx={mobileCardTableSx}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Month</TableCell>
                {columns.map((s) => (
                  <TableCell key={s.id} sx={{ fontWeight: 700 }} align="right">
                    {s.name}
                  </TableCell>
                ))}
                <TableCell sx={{ fontWeight: 700 }} align="right">
                  Total
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {[...rows].reverse().map((r) => (
                <TableRow key={r.key}>
                  <TableCell data-label="Month">{monthLabel(r.key)}</TableCell>
                  {r.amounts.map((a, i) => (
                    <TableCell key={columns[i].id} data-label={columns[i].name} align="right">
                      {a ? fmt(a) : "—"}
                    </TableCell>
                  ))}
                  <TableCell data-label="Total" align="right" sx={{ fontWeight: 600 }}>
                    {fmt(r.total)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </CardContent>
    </Card>
  );
}
