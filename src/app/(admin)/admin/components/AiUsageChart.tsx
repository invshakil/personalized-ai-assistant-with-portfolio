import { useTheme } from "@mui/material/styles";
import { alpha } from "@mui/material";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { UsageSummary } from "@/services/ai/types";
import { usd } from "./aiUsageFormat";

const dayLabel = (period: string) => {
  const [, m, d] = period.split("-").map(Number);
  return `${m}/${d}`;
};

interface AiUsageChartProps {
  daily: UsageSummary["daily"];
}

/** Daily AI cost over the last 30 days, in the theme's colours. */
export default function AiUsageChart({ daily }: AiUsageChartProps) {
  const theme = useTheme();
  const axis = { fontSize: 10, fill: theme.palette.text.secondary };
  const data = daily.map((d) => ({ name: dayLabel(d.period), cost: d.costUsd }));
  return (
    <ResponsiveContainer width="99%" height={180} debounce={50}>
      <BarChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={theme.palette.divider} />
        <XAxis dataKey="name" tick={axis} tickLine={false} axisLine={false} interval={4} />
        <YAxis
          tick={axis}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => `$${Number(v).toFixed(2)}`}
          width={48}
        />
        <Tooltip
          cursor={{ fill: alpha(theme.palette.primary.main, 0.08) }}
          formatter={(v) => [usd(Number(v ?? 0)), "Cost"]}
          contentStyle={{
            backgroundColor: theme.palette.background.paper,
            border: `1px solid ${theme.palette.divider}`,
            borderRadius: 8,
          }}
          labelStyle={{ color: theme.palette.text.primary }}
        />
        <Bar
          dataKey="cost"
          fill={theme.palette.primary.main}
          radius={[3, 3, 0, 0]}
          isAnimationActive={false}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
