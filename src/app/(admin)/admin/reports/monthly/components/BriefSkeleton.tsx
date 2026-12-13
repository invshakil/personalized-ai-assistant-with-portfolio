import { Box, Card, Skeleton } from "@mui/material";

/** The brief's shape while it loads, so nothing jumps when the numbers arrive. */
export default function BriefSkeleton() {
  const grid = (cols: object | string) => ({
    display: "grid",
    gridTemplateColumns: cols,
    gap: { xs: 2, md: 3 },
  });
  return (
    <Box
      role="status"
      aria-busy="true"
      aria-label="Loading the brief"
      sx={{ display: "grid", gap: { xs: 2, md: 3 } }}
    >
      <Skeleton variant="rounded" height={120} />
      <Card sx={{ p: 2 }}>
        <Box sx={grid("repeat(auto-fit, minmax(240px, 1fr))")}>
          {Array.from({ length: 3 }, (_, i) => (
            <Box key={i}>
              <Skeleton width="50%" />
              <Skeleton width="70%" height={36} />
              <Skeleton width="90%" />
            </Box>
          ))}
        </Box>
      </Card>
      <Box sx={grid({ xs: "1fr", md: "repeat(2, minmax(0, 1fr))" })}>
        <Skeleton variant="rounded" height={420} />
        <Skeleton variant="rounded" height={420} />
      </Box>
      <Skeleton variant="rounded" height={300} />
    </Box>
  );
}
