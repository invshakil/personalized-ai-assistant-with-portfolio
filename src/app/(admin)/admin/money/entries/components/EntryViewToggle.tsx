import { ToggleButton, ToggleButtonGroup } from "@mui/material";
import { History, ListTree } from "lucide-react";
import type { LedgerView } from "../types";

interface Props {
  view: LedgerView;
  onChange: (view: LedgerView) => void;
}

/** Switch the Ledger between its history (every entry) and its per-category report. */
export default function EntryViewToggle({ view, onChange }: Props) {
  return (
    <ToggleButtonGroup
      size="small"
      exclusive
      value={view}
      onChange={(_, v: LedgerView | null) => v && onChange(v)}
      aria-label="Ledger view"
      sx={{ mb: 2 }}
    >
      <ToggleButton value="history" sx={{ gap: 0.75, px: 1.5 }}>
        <History size={14} /> History
      </ToggleButton>
      <ToggleButton value="categories" sx={{ gap: 0.75, px: 1.5 }}>
        <ListTree size={14} /> By category
      </ToggleButton>
    </ToggleButtonGroup>
  );
}
