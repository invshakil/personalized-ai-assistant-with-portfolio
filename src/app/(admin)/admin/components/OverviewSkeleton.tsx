import { Box, Card, Skeleton } from "@mui/material";

/** The Overview's shape while it loads, so nothing jumps when the numbers arrive. */
export default function OverviewSkeleton() {
  return (
    <Box
      aria-busy="true"
      aria-label="Loading overview"
      sx={{ display: "grid", gap: { xs: 1.5, md: 2 } }}
    >
      <Skeleton variant="rounded" height={52} />
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" },
          gap: { xs: 1.5, md: 2 },
        }}
      >
        {Array.from({ length: 8 }, (_, i) => (
          <Card key={i} sx={{ p: 2 }}>
            <Skeleton width="60%" />
            <Skeleton width="80%" height={36} />
            <Skeleton width="40%" />
          </Card>
        ))}
      </Box>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" },
          gap: 2,
        }}
      >
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} variant="rounded" height={300} />
        ))}
      </Box>
    </Box>
  );
}
