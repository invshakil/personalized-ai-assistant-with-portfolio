import type { ReactNode } from "react";
import { Box } from "@mui/material";

/** A page's filters on one quiet bar above its table, wrapping on small screens. */
export default function FilterBar({ children }: { children: ReactNode }) {
  return (
    <Box
      role="search"
      sx={{
        mb: 2,
        p: 1.5,
        display: "flex",
        gap: 1.5,
        flexWrap: "wrap",
        alignItems: "center",
        bgcolor: "background.paper",
        border: 1,
        borderColor: "divider",
        borderRadius: (t) => `${Number(t.shape.borderRadius) + 4}px`,
      }}
    >
      {children}
    </Box>
  );
}
