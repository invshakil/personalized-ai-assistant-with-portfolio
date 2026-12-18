import { Fragment } from "react";
import { Chip, Collapse, TableCell, TableRow } from "@mui/material";
import StatusPill from "@/components/admin/StatusPill";
import AccountNameCell from "./AccountNameCell";
import type { MoneyAccountRow, MoneyEntryRow } from "@/types";
import { fmtCurrencyExact } from "../../format";
import AccountTransactionsPanel from "./AccountTransactionsPanel";
import AccountRowActions from "./AccountRowActions";

const balanceColor = (a: MoneyAccountRow) => {
  if (a.type === "CREDIT_CARD") return a.balance < 0 ? "error.main" : "success.main";
  return a.balance < 0 ? "error.main" : "text.primary";
};

interface Props {
  account: MoneyAccountRow;
  expanded: boolean;
  txLoading: boolean;
  entries: MoneyEntryRow[] | undefined;
  onToggleExpand: (id: string) => void;
  onEdit: (a: MoneyAccountRow) => void;
  onDelete: (a: MoneyAccountRow) => void;
  onTransfer: (a: MoneyAccountRow) => void;
  onTogglePin: (a: MoneyAccountRow) => void;
  pinning: boolean;
}

/** One account row plus its collapsible "recent transactions" panel. */
export default function AccountRow({
  account: a,
  expanded,
  txLoading,
  entries,
  onToggleExpand,
  onEdit,
  onDelete,
  onTransfer,
  onTogglePin,
  pinning,
}: Props) {
  return (
    <Fragment>
      <TableRow hover onClick={() => onToggleExpand(a.id)} sx={{ cursor: "pointer" }}>
        <TableCell data-label="Name" sx={{ fontWeight: 600 }}>
          <AccountNameCell account={a} expanded={expanded} />
        </TableCell>
        <TableCell data-label="Type">
          {a.accountTypeName}
          {a.currency !== "BDT" && (
            <Chip
              size="small"
              label={a.currency}
              variant="outlined"
              sx={{ ml: 0.5, height: 18, fontSize: "0.65rem" }}
            />
          )}
        </TableCell>
        <TableCell
          align="right"
          data-label="Balance"
          sx={{ fontWeight: 650, whiteSpace: "nowrap", color: balanceColor(a) }}
        >
          {fmtCurrencyExact(a.balance, a.currency)}
        </TableCell>
        <TableCell align="right" data-label="Available credit">
          {a.availableCredit != null ? fmtCurrencyExact(a.availableCredit, a.currency) : "—"}
        </TableCell>
        <TableCell data-label="Status">
          <StatusPill
            label={a.isActive ? "Active" : "Inactive"}
            tone={a.isActive ? "positive" : "neutral"}
          />
        </TableCell>
        <TableCell data-label="Actions">
          <AccountRowActions
            account={a}
            onEdit={onEdit}
            onDelete={onDelete}
            onTransfer={onTransfer}
            onTogglePin={onTogglePin}
            pinning={pinning}
          />
        </TableCell>
      </TableRow>
      <TableRow>
        <TableCell colSpan={6} sx={{ p: 0, border: 0, bgcolor: "background.default" }}>
          <Collapse in={expanded} timeout="auto" unmountOnExit>
            <AccountTransactionsPanel accountId={a.id} loading={txLoading} entries={entries} />
          </Collapse>
        </TableCell>
      </TableRow>
    </Fragment>
  );
}
