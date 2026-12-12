import { Fragment } from "react";
import { Collapse, IconButton, TableCell, TableRow, Typography } from "@mui/material";
import StatusPill from "@/components/admin/StatusPill";
import { ChevronDown, ChevronRight } from "lucide-react";
import EntityLink from "@/components/admin/EntityLink";
import type { PaymentTransaction, PaymentWithTenant } from "@/types";
import { MONTHS, STATUS_PILL, type EditPaymentState } from "../types";
import PaymentRowActionButtons from "./PaymentRowActionButtons";
import PaymentAmountCells from "./PaymentAmountCells";
import TransactionLog from "./TransactionLog";

interface PaymentRowProps {
  payment: PaymentWithTenant;
  isAllMonths: boolean;
  expanded: boolean;
  onToggleExpand: (id: string) => void;
  onEdit: (state: EditPaymentState) => void;
  onRecordPayment: (payment: PaymentWithTenant) => void;
  onApplyAdvance: (payment: PaymentWithTenant) => void;
  onManageCharges: (payment: PaymentWithTenant) => void;
  onManageVouchers: (payment: PaymentWithTenant) => void;
  onDelete: (id: string, tenantName: string) => void;
  onEditTx: (tx: PaymentTransaction) => void;
  onDeleteTx: (txId: string, isAdvance: boolean) => void;
}

export default function PaymentRow({
  payment: p,
  isAllMonths,
  expanded,
  onToggleExpand,
  onEdit,
  onRecordPayment,
  onApplyAdvance,
  onManageCharges,
  onManageVouchers,
  onDelete,
  onEditTx,
  onDeleteTx,
}: PaymentRowProps) {
  return (
    <Fragment>
      <TableRow hover>
        <TableCell sx={{ width: 32 }}>
          <IconButton
            size="small"
            onClick={() => onToggleExpand(p.id)}
            aria-label={expanded ? "Hide transactions" : "Show transactions"}
            aria-expanded={expanded}
          >
            {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </IconButton>
        </TableCell>
        <TableCell data-label="Tenant">
          <EntityLink href={`/admin/property/tenants/${p.tenantId}`} sx={{ fontWeight: 600 }}>
            {p.tenantName}
          </EntityLink>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
            {p.tenantCode}
            {isAllMonths ? ` · ${MONTHS[p.month - 1]} ${p.year}` : ""}
          </Typography>
        </TableCell>
        <TableCell data-label="Unit">
          {p.unitId ? (
            <EntityLink href={`/admin/property/units/${p.unitId}`}>{p.unitNumber}</EntityLink>
          ) : (
            <Typography variant="body2">—</Typography>
          )}
        </TableCell>
        <PaymentAmountCells payment={p} />
        <TableCell data-label="Status">
          <StatusPill
            label={STATUS_PILL[p.status]?.label ?? p.status}
            tone={STATUS_PILL[p.status]?.tone ?? "neutral"}
          />
        </TableCell>
        <TableCell align="right" data-label="Actions">
          <PaymentRowActionButtons
            payment={p}
            onEdit={onEdit}
            onRecordPayment={onRecordPayment}
            onApplyAdvance={onApplyAdvance}
            onManageCharges={onManageCharges}
            onManageVouchers={onManageVouchers}
            onDelete={onDelete}
          />
        </TableCell>
      </TableRow>

      <TableRow>
        <TableCell colSpan={9} sx={{ p: 0, border: 0 }}>
          <Collapse in={expanded}>
            <TransactionLog
              payment={p}
              onEdit={onEditTx}
              onDelete={onDeleteTx}
              onAddTransaction={onRecordPayment}
            />
          </Collapse>
        </TableCell>
      </TableRow>
    </Fragment>
  );
}
