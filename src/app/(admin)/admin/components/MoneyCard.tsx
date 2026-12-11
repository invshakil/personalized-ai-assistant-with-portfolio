import Link from "next/link";
import { Box, Link as MuiLink } from "@mui/material";
import { Wallet } from "lucide-react";
import SectionCard from "@/components/admin/dashboard/SectionCard";
import MetricLine from "@/components/admin/dashboard/MetricLine";
import ProgressMeter from "@/components/admin/dashboard/ProgressMeter";
import { signTone } from "@/components/admin/dashboard/tone";
import type { AdminOverview } from "@/types";
import { fmt } from "../finance/format";

interface MoneyCardProps {
  money: AdminOverview["money"];
  monthLabel: string;
}

/** Personal money this month: savings rate, income and spending, and loans. */
export default function MoneyCard({ money: m, monthLabel }: MoneyCardProps) {
  const rate = m.income > 0 ? m.savingsRate * 100 : 0;
  return (
    <SectionCard
      title="Personal money"
      subtitle={`Money Manager · ${monthLabel}`}
      icon={Wallet}
      tone="info"
      action={{ label: "Open", href: "/admin/money" }}
    >
      <ProgressMeter
        label="Savings rate"
        percent={rate}
        tone={rate > 0 ? "positive" : "negative"}
        detail={
          m.income > 0
            ? `${fmt(m.savings)} kept of ${fmt(m.income)} earned`
            : "No income recorded this month"
        }
      />
      <Box sx={{ mt: 1.5 }}>
        <MetricLine label="Income" value={fmt(m.income)} tone="positive" />
        <MetricLine label="Spending" value={fmt(m.expense)} />
        <MetricLine label="Savings" value={fmt(m.savings)} tone={signTone(m.savings)} total />
      </Box>
      <Box sx={{ mt: 1.5 }}>
        <MetricLine
          label={
            <MuiLink component={Link} href="/admin/money/people" underline="hover" color="inherit">
              Owed to me
            </MuiLink>
          }
          value={fmt(m.owedToMe)}
          tone={m.owedToMe > 0 ? "positive" : "neutral"}
        />
        <MetricLine
          label="Owed by me"
          value={fmt(m.owedByMe)}
          tone={m.owedByMe > 0 ? "negative" : "neutral"}
        />
      </Box>
    </SectionCard>
  );
}
