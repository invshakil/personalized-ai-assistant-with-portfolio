import { Box, Card, Typography } from "@mui/material";

interface BriefHeadlinesProps {
  lines: string[];
}

/** The month in a few plain sentences, before any number grid. */
export default function BriefHeadlines({ lines }: BriefHeadlinesProps) {
  return (
    <Card sx={{ p: { xs: 2, md: 2.5 }, mb: { xs: 2, md: 3 } }}>
      <Typography variant="overline" color="text.secondary" component="h2">
        The month in brief
      </Typography>
      <Box component="ul" sx={{ m: 0, mt: 0.5, pl: 2.5, display: "grid", gap: 0.75 }}>
        {lines.map((line) => (
          <Typography key={line} component="li" variant="body1">
            {line}
          </Typography>
        ))}
      </Box>
    </Card>
  );
}
