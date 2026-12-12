"use client";

import { Alert, Box, Button } from "@mui/material";
import { useMonthlyBrief } from "./hooks/useMonthlyBrief";
import BriefHeader from "./components/BriefHeader";
import BriefHeadlines from "./components/BriefHeadlines";
import BriefTiles from "./components/BriefTiles";
import BusinessBriefCard from "./components/BusinessBriefCard";
import PropertyBriefCard from "./components/PropertyBriefCard";
import MoneyBriefCard from "./components/MoneyBriefCard";
import BriefTrendCard from "./components/BriefTrendCard";
import BriefSkeleton from "./components/BriefSkeleton";

/** One month across the business, the flats and personal money. */
export default function MonthlyBriefPage() {
  const { month, setMonth, options, data, view, loading, error, reload, pdfHref } =
    useMonthlyBrief();

  return (
    <Box sx={{ display: "grid", gap: { xs: 1.5, md: 2 } }}>
      <BriefHeader
        month={month}
        options={options}
        onMonthChange={setMonth}
        pdfHref={pdfHref}
        data={data}
      />
      {error ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={reload}>
              Try again
            </Button>
          }
        >
          {error}
        </Alert>
      ) : loading || !data || !view ? (
        <BriefSkeleton />
      ) : (
        <>
          <BriefHeadlines lines={view.headlines} />
          <BriefTiles tiles={view.tiles} />
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" },
              gap: { xs: 1.5, md: 2 },
              alignItems: "start",
            }}
          >
            <MoneyBriefCard data={data} categories={view.categories} />
            <Box sx={{ display: "grid", gap: { xs: 1.5, md: 2 } }}>
              <BusinessBriefCard data={data} />
              <PropertyBriefCard data={data} collectionRate={view.collectionRate} />
            </Box>
          </Box>
          <BriefTrendCard rows={view.trend} summary={view.trendSummary} />
        </>
      )}
    </Box>
  );
}
