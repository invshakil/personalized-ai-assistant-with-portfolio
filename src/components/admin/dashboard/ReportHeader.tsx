import type { ReactNode } from "react";
import { Box, Typography } from "@mui/material";

interface ReportHeaderProps {
  title: string;
  /** The question the report answers, in a few words. */
  subtitle?: string;
  /** Period pickers and actions, shown to the right on wide screens. */
  children?: ReactNode;
}

/** A report's title with its controls on the same line. */
export default function ReportHeader({ title, subtitle, children }: ReportHeaderProps) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: { xs: "stretch", md: "flex-end" },
        justifyContent: "space-between",
        flexDirection: { xs: "column", md: "row" },
        gap: 2,
        mb: { xs: 2, md: 3 },
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography
          variant="h5"
          component="h1"
          sx={{ fontWeight: 700, fontSize: { xs: "1.25rem", md: "1.5rem" } }}
        >
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {children && (
        <Box sx={{ display: "flex", gap: 1.5, alignItems: "center", flexWrap: "wrap" }}>
          {children}
        </Box>
      )}
    </Box>
  );
}
