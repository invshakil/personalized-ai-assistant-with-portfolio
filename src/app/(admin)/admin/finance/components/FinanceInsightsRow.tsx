import { Box, Card, Typography } from "@mui/material";
import { Lightbulb } from "lucide-react";
import { fmt, fmtPct, fmtPeriod } from "../format";
import type { useFinanceInsights } from "../hooks/useFinanceInsights";

interface FinanceInsightsRowProps {
  insights: NonNullable<ReturnType<typeof useFinanceInsights>>;
}

/** Above this share of income, one client leaving would hurt: say so. */
const CONCENTRATION_WARNING = 0.5;

/** What the numbers say, in sentences: best month, biggest client, client count. */
export default function FinanceInsightsRow({ insights }: FinanceInsightsRowProps) {
  const { bestMonth, clients, topClient, clientConcentration } = insights;
  const lines = [
    bestMonth
      ? `Best month was ${fmtPeriod(bestMonth.period, { long: true })}, at ${fmt(bestMonth.amount)}.`
      : "No income in this range yet.",
    topClient
      ? `${topClient.name} brought in ${fmt(topClient.total)}, ${fmtPct(clientConcentration)} of income` +
        (clientConcentration > CONCENTRATION_WARNING
          ? ": most of your income depends on one client."
          : ".")
      : null,
    `${clients.length} client${clients.length === 1 ? "" : "s"} paid you in this range.`,
  ].filter((l): l is string => l !== null);

  return (
    <Card sx={{ mb: { xs: 2, md: 3 }, px: 2, py: 1.5 }}>
      <Box sx={{ display: "flex", gap: 1.5, alignItems: "flex-start" }}>
        <Box sx={{ color: "warning.main", display: "flex", pt: 0.25 }}>
          <Lightbulb size={18} aria-hidden />
        </Box>
        <Box component="ul" sx={{ m: 0, p: 0, listStyle: "none", display: "grid", gap: 0.5 }}>
          {lines.map((line) => (
            <Typography component="li" variant="body2" key={line}>
              {line}
            </Typography>
          ))}
        </Box>
      </Box>
    </Card>
  );
}
