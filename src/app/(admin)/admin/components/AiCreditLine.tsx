import { Box, Chip, Typography } from "@mui/material";
import type { UsageSummary } from "@/services/ai/types";
import { expiryColor, expiryLabel } from "@/lib/aiCredit";
import { toneText } from "@/components/admin/dashboard/tone";
import { usd } from "./aiUsageFormat";

interface AiCreditLineProps {
  overBudget: boolean;
  credit: UsageSummary["credit"];
}

/** The over-budget flag and the prepaid credit left, with its expiry. */
export default function AiCreditLine({ overBudget, credit }: AiCreditLineProps) {
  if (!overBudget && !credit) return null;
  const tone = credit ? expiryColor(credit) : "default";
  const expiry = credit ? expiryLabel(credit) : null;
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5, flexWrap: "wrap" }}>
      {overBudget && <Chip label="Over budget" size="small" color="error" />}
      {credit && (
        <>
          <Typography variant="caption" color="text.secondary">
            Prepaid credit left (est.)
          </Typography>
          <Typography
            variant="caption"
            sx={{ fontWeight: 700, color: toneText(tone === "error" ? "negative" : "positive") }}
          >
            {usd(credit.remainingUsd)}
          </Typography>
          {expiry && (
            <Chip
              label={expiry}
              size="small"
              color={tone === "default" ? undefined : tone}
              variant={tone === "default" ? "outlined" : "filled"}
              sx={{ height: 20, fontSize: "0.68rem" }}
            />
          )}
        </>
      )}
    </Box>
  );
}
