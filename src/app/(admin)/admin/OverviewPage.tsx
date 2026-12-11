"use client";

import { Alert, Box, Button, Skeleton } from "@mui/material";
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
  const { data, usage, usageLoaded, loading, error, greeting, tiles, attention, reload } =
    useOverview();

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
          {error ?? "Couldn’t load your overview."}
        </Alert>
      ) : (
        <>
          {/* Wait for AI usage too, so "all clear" never flips to "over budget". */}
          {usageLoaded ? (
            <AttentionPanel items={attention} />
          ) : (
            <Skeleton variant="rounded" height={52} />
          )}
          <OverviewTiles tiles={tiles} />
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" },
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
            {usage && <AiUsageCard usage={usage} />}
          </Box>
        </>
      )}
    </Box>
  );
}
