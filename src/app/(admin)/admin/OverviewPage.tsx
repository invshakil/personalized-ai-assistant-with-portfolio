"use client";

import { Alert, Box, Button } from "@mui/material";
import { useOverview } from "./hooks/useOverview";
import OverviewHeader from "./components/OverviewHeader";
import AttentionPanel from "./components/AttentionPanel";
import OverviewTiles from "./components/OverviewTiles";
import BusinessCard from "./components/BusinessCard";
import PropertyCard from "./components/PropertyCard";
import MoneyCard from "./components/MoneyCard";
import AiUsageCard from "./components/AiUsageCard";
import OverviewSkeleton from "./components/OverviewSkeleton";

export default function OverviewPage() {
  const { data, usage, loading, error, greeting, tiles, attention, reload } = useOverview();

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: { xs: 2, md: 2.5 } }}>
      <OverviewHeader greeting={greeting} monthLabel={data?.monthLabel} />

      {loading && !data ? (
        <OverviewSkeleton />
      ) : error || !data ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={reload}>
              Try again
            </Button>
          }
        >
          Couldn’t load your overview. {error}
        </Alert>
      ) : (
        <>
          <AttentionPanel items={attention} />
          <OverviewTiles tiles={tiles} />
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                md: "repeat(2, minmax(0, 1fr))",
                xl: "repeat(3, minmax(0, 1fr))",
              },
              gap: { xs: 1.5, md: 2 },
              alignItems: "stretch",
            }}
          >
            <BusinessCard
              finance={data.finance}
              monthLabel={data.monthLabel}
              fiscalYear={data.fiscalYear}
            />
            <PropertyCard property={data.property} monthLabel={data.monthLabel} />
            <MoneyCard money={data.money} monthLabel={data.monthLabel} />
          </Box>
          {usage && <AiUsageCard usage={usage} />}
        </>
      )}
    </Box>
  );
}
