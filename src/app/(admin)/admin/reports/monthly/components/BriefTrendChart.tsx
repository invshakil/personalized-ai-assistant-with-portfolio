import { useTheme } from "@mui/material/styles";
import { alpha } from "@mui/material";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmt } from "../../../finance/format";

export interface TrendRow {
  label: string;
  business: number;
  property: number;
  savings: number;
}

const SERIES = [
  { key: "business", name: "Business net", color: "primary" },
  { key: "property", name: "Property net", color: "info" },
  { key: "savings", name: "Personal savings", color: "success" },
] as const;

/** Grouped bars per month, in the theme's colours. */
export default function BriefTrendChart({ rows }: { rows: TrendRow[] }) {
  const theme = useTheme();
  const axis = { fontSize: 11, fill: theme.palette.text.secondary };
  const compact = (v: number) =>
    Math.abs(v) >= 1000 ? `${Math.round(v / 1000).toLocaleString("en-IN")}k` : String(v);
  return (
    <ResponsiveContainer width="99%" height={240} debounce={50}>
      <BarChart data={rows} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={theme.palette.divider} />
        <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} />
        <YAxis tick={axis} tickLine={false} axisLine={false} tickFormatter={compact} width={44} />
        <ReferenceLine y={0} stroke={theme.palette.divider} />
        <Tooltip
          cursor={{ fill: alpha(theme.palette.primary.main, 0.06) }}
          formatter={(v, name) => [fmt(Number(v ?? 0)), name]}
          contentStyle={{
            backgroundColor: theme.palette.background.paper,
            border: `1px solid ${theme.palette.divider}`,
            borderRadius: 8,
          }}
          labelStyle={{ color: theme.palette.text.primary }}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: theme.palette.text.secondary }} />
        {SERIES.map((s) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            name={s.name}
            fill={theme.palette[s.color].main}
            radius={[3, 3, 0, 0]}
            isAnimationActive={false}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
