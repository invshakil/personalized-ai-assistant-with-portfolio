import { Box, Card, Skeleton } from "@mui/material";

/** The brief's shape while it loads, so nothing jumps when the numbers arrive. */
export default function BriefSkeleton() {
  const grid = (cols: object) => ({
    display: "grid",
    gridTemplateColumns: cols,
    gap: { xs: 1.5, md: 2 },
  });
  return (
    <Box
      aria-busy="true"
      aria-label="Loading the brief"
      sx={{ display: "grid", gap: { xs: 1.5, md: 2 } }}
    >
      <Skeleton variant="rounded" height={120} />
      <Box sx={grid({ xs: "1fr", sm: "repeat(3, minmax(0, 1fr))" })}>
        {Array.from({ length: 3 }, (_, i) => (
          <Card key={i} sx={{ p: 2 }}>
            <Skeleton width="50%" />
            <Skeleton width="70%" height={36} />
            <Skeleton width="90%" />
          </Card>
        ))}
      </Box>
      <Box sx={grid({ xs: "1fr", md: "repeat(2, minmax(0, 1fr))" })}>
        <Skeleton variant="rounded" height={420} />
        <Skeleton variant="rounded" height={420} />
      </Box>
      <Skeleton variant="rounded" height={300} />
    </Box>
  );
}
