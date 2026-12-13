import Link from "next/link";
import { Box, Button, Typography } from "@mui/material";
import { FileBarChart, Sparkles, Wallet } from "lucide-react";

const ACTIONS = [
  { href: "/admin/ai-assistant", label: "AI Assistant", icon: Sparkles, primary: true },
  { href: "/admin/money", label: "Money Manager", icon: Wallet, primary: false },
  { href: "/admin/reports/monthly", label: "Monthly brief", icon: FileBarChart, primary: false },
];

interface OverviewHeaderProps {
  greeting: string;
  /** "March 2026"; absent until the overview loads. */
  monthLabel?: string;
}

/** Greeting, the month the numbers cover, and the three shortcuts. */
export default function OverviewHeader({ greeting, monthLabel }: OverviewHeaderProps) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: { xs: "flex-start", md: "flex-end" },
        justifyContent: "space-between",
        flexDirection: { xs: "column", md: "row" },
        gap: 2,
      }}
    >
      <Box>
        <Typography
          variant="h5"
          component="h1"
          sx={{ fontWeight: 700, fontSize: { xs: "1.25rem", md: "1.5rem" } }}
        >
          {greeting}, Shakil
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {monthLabel
            ? `Here's where things stand for ${monthLabel}.`
            : "Your business, property and money at a glance."}
        </Typography>
      </Box>
      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
        {ACTIONS.map(({ href, label, icon: Icon, primary }) => (
          <Button
            key={href}
            component={Link}
            href={href}
            size="small"
            variant={primary ? "contained" : "outlined"}
            startIcon={<Icon size={15} />}
          >
            {label}
          </Button>
        ))}
      </Box>
    </Box>
  );
}
