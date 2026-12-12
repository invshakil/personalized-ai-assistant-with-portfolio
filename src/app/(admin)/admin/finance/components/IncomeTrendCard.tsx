import { Card, CardContent, Typography, Box } from "@mui/material";
import type { FinanceDashboardData } from "../types";
import { fmt, fmtShort, fmtPeriod } from "../format";
import IncomeTrendChart from "./IncomeTrendChart";

interface IncomeTrendCardProps {
  monthlyIncome: FinanceDashboardData["monthlyIncome"];
}

/** Income per month over the range, with the average and the peak called out. */
export default function IncomeTrendCard({ monthlyIncome }: IncomeTrendCardProps) {
  const monthly = monthlyIncome.map((m) => ({ label: fmtPeriod(m.period), amount: m.amount }));

  // At-a-glance trend stats — so the chart reads without hovering.
  const months = monthly.length;
  const avg = months ? monthly.reduce((s, m) => s + m.amount, 0) / months : 0;
  const peak = monthly.reduce(
    (best, m) => (m.amount > best.amount ? m : best),
    monthly[0] ?? { label: "—", amount: 0 }
  );
  // Point value labels only fit when the series is short; otherwise rely on
  // the axis + reference line + caption to stay readable.
  const showPointLabels = months > 0 && months <= 14;

  return (
    <Card sx={{ bgcolor: "background.paper", minWidth: 0 }}>
      <CardContent>
        <Box
          sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", mb: 1 }}
        >
          <Typography variant="subtitle2" color="text.secondary" sx={{ fontWeight: 600 }}>
            Monthly Income Trend
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Avg {fmtShort(avg)}/mo
          </Typography>
        </Box>
        <Typography variant="caption" sx={{ display: "block", mb: 1.5, color: "text.secondary" }}>
          {months ? (
            <>
              Peak{" "}
              <Box component="span" sx={{ color: "primary.main", fontWeight: 600 }}>
                {fmt(peak.amount)}
              </Box>{" "}
              in {peak.label} · {months} month{months === 1 ? "" : "s"} tracked
            </>
          ) : (
            "No income in this range"
          )}
        </Typography>
        <IncomeTrendChart monthly={monthly} avg={avg} showPointLabels={showPointLabels} />
      </CardContent>
    </Card>
  );
}
