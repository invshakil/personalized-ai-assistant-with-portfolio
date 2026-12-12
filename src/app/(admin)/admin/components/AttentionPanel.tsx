import Link from "next/link";
import { Box, Button, Card, Typography } from "@mui/material";
import { CheckCircle2 } from "lucide-react";
import { toneMain, toneTint } from "@/components/admin/dashboard/tone";
import type { AttentionItem } from "../overviewModel";

/** Read by screen readers, not shown: urgency isn't told by colour alone. */
const visuallyHidden = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
} as const;

interface AttentionPanelProps {
  items: AttentionItem[];
}

/** What needs acting on now, most urgent first, or a quiet all-clear. */
export default function AttentionPanel({ items }: AttentionPanelProps) {
  if (items.length === 0) {
    return (
      <Card sx={{ px: 2, py: 1.5, display: "flex", alignItems: "center", gap: 1.25 }}>
        <Box sx={(t) => ({ color: toneMain(t, "positive"), display: "flex" })}>
          <CheckCircle2 size={18} aria-hidden />
        </Box>
        <Typography variant="body2">
          Nothing needs your attention: rent is in, cards are clear and spending is under income.
        </Typography>
      </Card>
    );
  }

  return (
    <Card component="section" aria-label="Needs attention" sx={{ p: 0.5 }}>
      <Typography
        variant="overline"
        color="text.secondary"
        sx={{ px: 1.5, pt: 1, display: "block", lineHeight: 1.5 }}
      >
        Needs attention
      </Typography>
      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
        {items.map((item) => (
          <Box
            component="li"
            key={item.key}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.25,
              px: 1.5,
              py: 0.75,
              borderRadius: 1,
            }}
          >
            <Box
              aria-hidden
              sx={(t) => ({
                width: 8,
                height: 8,
                borderRadius: "50%",
                flexShrink: 0,
                bgcolor: toneMain(t, item.tone),
                boxShadow: `0 0 0 4px ${toneTint(t, item.tone, 0.18)}`,
              })}
            />
            <Typography variant="body2" sx={{ flex: 1, minWidth: 0 }}>
              <Box component="span" sx={visuallyHidden}>
                {item.tone === "negative" ? "Urgent: " : "Heads-up: "}
              </Box>
              {item.text}
            </Typography>
            <Button component={Link} href={item.href} size="small" sx={{ flexShrink: 0 }}>
              {item.linkLabel}
            </Button>
          </Box>
        ))}
      </Box>
    </Card>
  );
}
