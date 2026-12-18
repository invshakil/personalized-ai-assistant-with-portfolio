import { Alert, Box, CircularProgress, Typography } from "@mui/material";
import type { CategoryBreakdown, CategoryBreakdownRow } from "@/types";
import CategoryBreakdownSection from "./CategoryBreakdownSection";

interface Props {
  data: CategoryBreakdown | null;
  loading: boolean;
  error: string | null;
  /** Open a category's entries in the History view. */
  onOpenCategory: (row: CategoryBreakdownRow) => void;
}

/** The Ledger's "By category" view: one section per picked group (or all categories). */
export default function CategoryBreakdownView({ data, loading, error, onOpenCategory }: Props) {
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }
  const sections = data.sections.filter((s) => s.rows.length > 0);
  // Only worth a note when a category really does show under two sections.
  const shown = sections.flatMap((s) => [...new Set(s.rows.map((r) => r.categoryId))]);
  const repeats = new Set(shown).size < shown.length;
  if (sections.length === 0) {
    return (
      <Typography color="text.secondary" sx={{ textAlign: "center", py: 4 }}>
        No income or expense entries match these filters
      </Typography>
    );
  }
  return (
    <Box sx={{ opacity: loading ? 0.55 : 1, transition: "opacity 120ms" }} aria-busy={loading}>
      {repeats && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          A category in more than one group shows under each of them. The totals above count its
          entries once, so they are less than the subtotals added up.
        </Typography>
      )}
      {sections.map((s) => (
        <CategoryBreakdownSection
          key={s.groupId ?? s.name}
          section={s}
          onOpenCategory={onOpenCategory}
        />
      ))}
    </Box>
  );
}
