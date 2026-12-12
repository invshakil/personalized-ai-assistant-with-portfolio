import type { ReactNode } from "react";
import { useTheme } from "@mui/material/styles";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  LabelList,
} from "recharts";
import { fmt, fmtShort } from "../format";

interface IncomeTrendChartProps {
  monthly: { label: string; amount: number }[];
  avg: number;
  showPointLabels: boolean;
}

/** The income area chart, in the theme's colours. */
export default function IncomeTrendChart({ monthly, avg, showPointLabels }: IncomeTrendChartProps) {
  // Theme colours, so light mode and a custom primary colour apply here too.
  const { palette } = useTheme();
  const brand = palette.primary.main;
  const muted = palette.text.secondary;
  const months = monthly.length;
  const tooltipStyle = {
    contentStyle: {
      backgroundColor: palette.background.paper,
      border: `1px solid ${palette.divider}`,
      borderRadius: 8,
    },
    labelStyle: { color: palette.text.primary },
  };
  return (
    <ResponsiveContainer width="99%" height={240} debounce={50}>
      <AreaChart data={monthly} margin={{ top: 18, right: 12, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={brand} stopOpacity={0.35} />
            <stop offset="100%" stopColor={brand} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke={palette.divider} />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 10, fill: muted }}
          interval={showPointLabels ? 0 : "preserveStartEnd"}
        />
        <YAxis tick={{ fontSize: 10, fill: muted }} tickFormatter={(v) => fmtShort(v)} width={56} />
        <Tooltip formatter={(v) => [fmt(Number(v ?? 0)), "Income"]} {...tooltipStyle} />
        {months > 0 && (
          <ReferenceLine y={avg} stroke={muted} strokeDasharray="4 4" strokeOpacity={0.6} />
        )}
        <Area
          type="monotone"
          dataKey="amount"
          stroke={brand}
          strokeWidth={2}
          fill="url(#incomeFill)"
          dot={showPointLabels ? { r: 2.5, fill: brand } : false}
          isAnimationActive={false}
        >
          {showPointLabels && (
            <LabelList
              dataKey="amount"
              position="top"
              formatter={(v: ReactNode) => fmtShort(Number(v ?? 0))}
              style={{ fontSize: 9, fill: palette.text.primary, fontWeight: 600 }}
            />
          )}
        </Area>
      </AreaChart>
    </ResponsiveContainer>
  );
}
