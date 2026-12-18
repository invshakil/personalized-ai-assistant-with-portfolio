import { Box, Typography } from "@mui/material";
import { ChevronDown, ChevronRight, Pin } from "lucide-react";
import EntityLink from "@/components/admin/EntityLink";
import type { MoneyAccountRow } from "@/types";
import AccountTypeIcon from "./AccountTypeIcon";

interface Props {
  account: MoneyAccountRow;
  expanded: boolean;
}

/** The account's name with its kind of account and an expand marker. */
export default function AccountNameCell({ account: a, expanded }: Props) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
      <Box sx={{ color: "text.secondary", display: "flex" }}>
        {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
      </Box>
      <AccountTypeIcon type={a.type} />
      <Box sx={{ minWidth: 0 }}>
        <EntityLink href={`/admin/money/entries?account=${a.id}&period=all`} inline stopPropagation>
          {a.name}
        </EntityLink>
        {a.isPinned && (
          <Box
            component="span"
            role="img"
            title="Pinned"
            aria-label="Pinned"
            sx={{
              ml: 0.75,
              color: "primary.main",
              display: "inline-flex",
              verticalAlign: "middle",
            }}
          >
            <Pin size={12} />
          </Box>
        )}
        {!a.isActive && (
          <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
            Not in use
          </Typography>
        )}
      </Box>
    </Box>
  );
}
