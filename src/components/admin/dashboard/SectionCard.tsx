import type { ReactNode } from "react";
import Link from "next/link";
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  type SxProps,
  type Theme,
} from "@mui/material";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { toneMain, toneTint, type Tone } from "./tone";

interface SectionCardProps {
  title: string;
  /** A short line under the title, such as the period the card covers. */
  subtitle?: string;
  icon?: LucideIcon;
  tone?: Tone;
  /** A link in the header to the page with the detail. */
  action?: { label: string; href: string };
  children: ReactNode;
  sx?: SxProps<Theme>;
}

/** A dashboard card with a consistent header: icon, title, period, one link. */
export default function SectionCard({
  title,
  subtitle,
  icon: Icon,
  tone = "primary",
  action,
  children,
  sx,
}: SectionCardProps) {
  return (
    <Card sx={{ height: "100%", ...sx }}>
      <CardContent sx={{ p: { xs: 2, md: 2.5 }, "&:last-child": { pb: { xs: 2, md: 2.5 } } }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, mb: 2 }}>
          {Icon && (
            <Box
              sx={(t) => ({
                width: 32,
                height: 32,
                borderRadius: 1,
                flexShrink: 0,
                display: "grid",
                placeItems: "center",
                bgcolor: toneTint(t, tone),
                color: toneMain(t, tone),
              })}
            >
              <Icon size={16} aria-hidden />
            </Box>
          )}
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1.3 }} noWrap>
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="caption" color="text.secondary" noWrap sx={{ display: "block" }}>
                {subtitle}
              </Typography>
            )}
          </Box>
          {action && (
            <Button
              component={Link}
              href={action.href}
              size="small"
              endIcon={<ArrowRight size={14} />}
              sx={{ flexShrink: 0, minWidth: 0 }}
            >
              {action.label}
            </Button>
          )}
        </Box>
        {children}
      </CardContent>
    </Card>
  );
}
