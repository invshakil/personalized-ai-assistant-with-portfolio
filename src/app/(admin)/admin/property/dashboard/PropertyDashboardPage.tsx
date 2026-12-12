"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Box, Card, Typography, CircularProgress, Alert } from "@mui/material";

import ReportHeader from "@/components/admin/dashboard/ReportHeader";
import SearchableSelect from "@/components/admin/SearchableSelect";
import { MONTHS } from "./format";
import { useDashboardData } from "./hooks/useDashboardData";
import DashboardStatsRow from "./components/DashboardStatsRow";
import TenantStatsRow from "./components/TenantStatsRow";
import PendingRentChangesAlert from "./components/PendingRentChangesAlert";
import TenantMovementsCard from "./components/TenantMovementsCard";
import OutstandingDuesCard from "./components/OutstandingDuesCard";

const PropertyCharts = dynamic(() => import("./PropertyCharts"), {
  ssr: false,
  loading: () => (
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" }, gap: 3, mb: 3 }}>
      <Card sx={{ bgcolor: "background.paper", height: 280 }} />
      <Card sx={{ bgcolor: "background.paper", height: 280 }} />
    </Box>
  ),
});

// The year picker reaches back three years and one ahead of this one, so it
// never runs out as time passes.
const THIS_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 5 }, (_, i) => String(THIS_YEAR - 3 + i)).map((y) => ({
  value: y,
  label: y,
}));
const MONTH_OPTIONS = MONTHS.map((m, i) => ({ value: String(i + 1), label: m }));

export default function PropertyDashboardPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const { data, loading, error } = useDashboardData(month, year);

  return (
    <Box>
      <ReportHeader
        title="Property Dashboard"
        subtitle="Did the rent come in, and what did the property earn? One month at a time."
      >
        <SearchableSelect
          label="Month"
          value={String(month)}
          options={MONTH_OPTIONS}
          onChange={(v) => v && setMonth(Number(v))}
          sx={{ minWidth: 150 }}
        />
        <SearchableSelect
          label="Year"
          value={String(year)}
          options={YEAR_OPTIONS}
          onChange={(v) => v && setYear(Number(v))}
          sx={{ minWidth: 110 }}
        />
      </ReportHeader>

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
          <CircularProgress />
        </Box>
      ) : data ? (
        <>
          <DashboardStatsRow data={data} />
          <TenantStatsRow data={data} />

          <PropertyCharts data={data} month={month} year={year} />

          <PendingRentChangesAlert changes={data.pendingRentChanges} />

          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 3, alignItems: "flex-start" }}>
            <TenantMovementsCard movements={data.tenantMovements} />
            <OutstandingDuesCard topDue={data.topDue} />
          </Box>
        </>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : (
        <Typography color="text.secondary">No data available.</Typography>
      )}
    </Box>
  );
}
