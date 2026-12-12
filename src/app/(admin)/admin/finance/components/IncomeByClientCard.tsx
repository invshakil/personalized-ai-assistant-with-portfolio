import { Card, CardContent, Typography, Box } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import type { FinanceDashboardData } from "../types";
import ClientShareRow from "./ClientShareRow";

interface IncomeByClientCardProps {
  bySource: FinanceDashboardData["bySource"];
}

/** Each client's income over the range, biggest first, with its share. */
export default function IncomeByClientCard({ bySource }: IncomeByClientCardProps) {
  const { palette } = useTheme();
  const SOURCE_COLORS = [
    palette.primary.main,
    palette.info.main,
    palette.success.main,
    palette.warning.main,
    palette.secondary.main,
  ];
  // Ranked descending so the list is glanceable.
  const sources = [...bySource].sort((a, b) => b.total - a.total);
  const sourceTotal = sources.reduce((s, c) => s + c.total, 0);
  const sourceMax = Math.max(...sources.map((s) => s.total), 1);

  return (
    <Card sx={{ bgcolor: "background.paper", minWidth: 0 }}>
      <CardContent>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            mb: 1.5,
          }}
        >
          <Typography variant="subtitle2" color="text.secondary" sx={{ fontWeight: 600 }}>
            Income by Client
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {sources.length} client{sources.length === 1 ? "" : "s"}
          </Typography>
        </Box>

        {sources.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: "center" }}>
            No income in this range
          </Typography>
        ) : (
          <Box sx={{ maxHeight: 240, overflow: "auto", pr: 0.5 }}>
            {sources.map((c, i) => (
              <ClientShareRow
                key={c.sourceId}
                name={c.name}
                total={c.total}
                share={sourceTotal ? (c.total / sourceTotal) * 100 : 0}
                barPercent={(c.total / sourceMax) * 100}
                color={SOURCE_COLORS[i % SOURCE_COLORS.length]}
                last={i === sources.length - 1}
              />
            ))}
          </Box>
        )}
      </CardContent>
    </Card>
  );
}
