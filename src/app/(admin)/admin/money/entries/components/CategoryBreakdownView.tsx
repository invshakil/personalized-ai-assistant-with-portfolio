import { Alert, Box, CircularProgress, Typography } from "@mui/material";
import type { CategoryBreakdown } from "@/types";
import CategoryBreakdownSection from "./CategoryBreakdownSection";

interface Props {
  data: CategoryBreakdown | null;
  loading: boolean;
  error: string | null;
  /** Open a category's entries in the History view. */
  onOpenCategory: (categoryId: string) => void;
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
  if (sections.length === 0) {
    return (
      <Typography color="text.secondary" sx={{ textAlign: "center", py: 4 }}>
        No income or expense entries match these filters
      </Typography>
    );
  }
  return (
    <Box sx={{ opacity: loading ? 0.55 : 1, transition: "opacity 120ms" }} aria-busy={loading}>
      {sections.length > 1 && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          A category in more than one group shows under each, so add up the totals above, not the
          subtotals.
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
