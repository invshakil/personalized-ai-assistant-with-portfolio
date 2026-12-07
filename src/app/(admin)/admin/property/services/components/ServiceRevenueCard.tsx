import {
  Box,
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
import type { ServiceEntry } from "../types";
import { fmt, serviceRevenue } from "../types";

interface ServiceRevenueCardProps {
  services: ServiceEntry[];
  /** Billed per service over the chosen period; null while it loads. */
  report: ServiceRevenueReport | null;
}

const head = (label: string, align?: "right") => (
  <TableCell sx={{ fontWeight: 700 }} align={align}>
    {label}
  </TableCell>
);

/** Each service now (tenants, monthly fee total) and what it billed over the period. */
export default function ServiceRevenueCard({ services, report }: ServiceRevenueCardProps) {
  const billed = new Map(report?.services.map((s) => [s.id, s.total]) ?? []);
  const monthlyNow = services.reduce((sum, s) => sum + serviceRevenue(s), 0);
  const rows = services
    .map((s) => ({
      name: s.name,
      tenants: s.assignedCount,
      monthly: serviceRevenue(s),
      billed: billed.get(s.id) ?? 0,
    }))
    .sort((a, b) => b.billed - a.billed || b.monthly - a.monthly);

  return (
    <Card sx={{ bgcolor: "background.paper" }}>
      <CardContent>
        <Box sx={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", mb: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            Service revenue
          </Typography>
          <Box sx={{ textAlign: "right" }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: "success.main" }}>
              {report ? fmt(report.total) : "…"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              billed {report ? `in ${report.label}` : ""} (from service dates) · {fmt(monthlyNow)}
              /mo now
            </Typography>
          </Box>
        </Box>
        <TableContainer>
          <Table size="small" sx={mobileCardTableSx}>
            <TableHead>
              <TableRow>
                {head("Service")}
                {head("Tenants now", "right")}
                {head("Monthly now", "right")}
                {head(report ? `Billed in ${report.label}` : "Billed", "right")}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.name}>
                  <TableCell data-label="Service" sx={{ fontWeight: 600 }}>
                    {r.name}
                  </TableCell>
                  <TableCell data-label="Tenants now" align="right">
                    {r.tenants}
                  </TableCell>
                  <TableCell data-label="Monthly now" align="right">
                    {fmt(r.monthly)}
                  </TableCell>
                  <TableCell
                    data-label="Billed"
                    align="right"
                    sx={{ fontWeight: 600, color: "primary.main" }}
                  >
                    {fmt(r.billed)}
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
