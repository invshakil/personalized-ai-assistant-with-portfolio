import { Box, Typography } from "@mui/material";
import MetricLine from "@/components/admin/dashboard/MetricLine";
import { toneText } from "@/components/admin/dashboard/tone";
import type { CategoryChange } from "@/lib/monthlyBriefModel";
import { fmt } from "../../../finance/format";

interface SpendingByCategoryProps {
  categories: CategoryChange[];
  previousLabel: string;
}

/** The biggest spending categories, each with its change from the month before. */
export default function SpendingByCategory({ categories, previousLabel }: SpendingByCategoryProps) {
  const prev = previousLabel.split(" ")[0];
  return (
    <Box sx={{ mt: 2 }}>
      <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
        Where it went
      </Typography>
      {categories.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          No spending recorded.
        </Typography>
      ) : (
        categories.map((c) => (
          <MetricLine
            key={c.categoryId}
            label={
              <>
                {c.name}{" "}
                <Box component="span" sx={{ color: toneText(c.tone), fontSize: "0.75rem" }}>
                  {c.diff === 0
                    ? `same as ${prev}`
                    : `${c.diff > 0 ? "+" : "−"}${fmt(Math.abs(c.diff))} vs ${prev}`}
                </Box>
              </>
            }
            value={fmt(c.total)}
            wrapLabel
          />
        ))
      )}
    </Box>
  );
}
