import { Button } from "@mui/material";
import { Download } from "lucide-react";
import PageHeader from "@/components/admin/PageHeader";
import SearchableSelect from "@/components/admin/SearchableSelect";
import type { MonthlyBrief } from "@/types";

interface BriefHeaderProps {
  month: string;
  options: { value: string; label: string }[];
  onMonthChange: (month: string) => void;
  pdfHref: string;
  data: MonthlyBrief | null;
}

/** The brief's title, what it compares against, the month picker and the PDF. */
export default function BriefHeader({
  month,
  options,
  onMonthChange,
  pdfHref,
  data,
}: BriefHeaderProps) {
  const subtitle = data
    ? `${data.monthLabel}${data.isCurrentMonth ? " so far" : ""}, compared with ${data.previousLabel} and ${data.lastYearLabel}. Business, flats and your own money, kept apart.`
    : "One month across the business, the flats and your own money.";
  return (
    <PageHeader
      title="Monthly brief"
      subtitle={subtitle}
      actions={
        <>
          <SearchableSelect
            label="Month"
            value={month}
            options={options}
            onChange={(v) => v && onMonthChange(v)}
            sx={{ minWidth: 200 }}
          />
          <Button
            component="a"
            href={pdfHref}
            target="_blank"
            rel="noopener noreferrer"
            variant="outlined"
            startIcon={<Download size={16} />}
          >
            Download PDF
          </Button>
        </>
      }
    />
  );
}
