import { Box, Pagination, Typography } from "@mui/material";

interface EntryPaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

/** "Showing 101–200 of 1,234" and the page buttons. Hidden when everything fits on one page. */
export default function EntryPagination({
  page,
  pageSize,
  total,
  onPageChange,
}: EntryPaginationProps) {
  const pages = Math.max(Math.ceil(total / pageSize), 1);
  if (pages <= 1) return null;
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  const fmt = (n: number) => n.toLocaleString("en-IN");
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 1.5,
        mt: 2,
      }}
    >
      <Typography variant="body2" color="text.secondary">
        Showing {fmt(first)}–{fmt(last)} of {fmt(total)}
      </Typography>
      <Pagination count={pages} page={page} onChange={(_, p) => onPageChange(p)} />
    </Box>
  );
}
