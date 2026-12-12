import { useId, useState } from "react";
import { Box, Button, IconButton, Tooltip } from "@mui/material";
import { MoreHorizontal, Pencil, Plus } from "lucide-react";
import type { PaymentWithTenant } from "@/types";
import type { EditPaymentState } from "../types";
import PaymentMoreMenu from "./PaymentMoreMenu";
import { paymentMenuActions } from "./paymentMenuActions";

export interface PaymentRowActionButtonsProps {
  payment: PaymentWithTenant;
  onEdit: (state: EditPaymentState) => void;
  onRecordPayment: (payment: PaymentWithTenant) => void;
  onApplyAdvance: (payment: PaymentWithTenant) => void;
  onManageCharges: (payment: PaymentWithTenant) => void;
  onManageVouchers: (payment: PaymentWithTenant) => void;
  onDelete: (id: string, tenantName: string) => void;
}

/**
 * Record a payment is the one action done most, so it stays a visible button.
 * Edit stays one click away; the rarer actions sit in a "More" menu instead of
 * a row of eight icons.
 */
export default function PaymentRowActionButtons(props: PaymentRowActionButtonsProps) {
  const { payment: p } = props;
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const id = useId();
  const more = paymentMenuActions(props);
  const edit = () =>
    props.onEdit({
      id: p.id,
      tenantName: p.tenantName,
      rentDue: String(p.rentDue),
      notes: p.notes ?? "",
    });

  return (
    <Box sx={{ display: "flex", gap: 0.5, alignItems: "center", justifyContent: "flex-end" }}>
      {p.balance > 0 && (
        <Button
          size="small"
          variant="outlined"
          startIcon={<Plus size={14} />}
          onClick={() => props.onRecordPayment(p)}
        >
          Record
        </Button>
      )}
      <Tooltip title="Edit payment">
        <IconButton size="small" onClick={edit} aria-label="Edit payment">
          <Pencil size={15} />
        </IconButton>
      </Tooltip>
      <Tooltip title="More">
        <IconButton
          size="small"
          onClick={(e) => setAnchor(e.currentTarget)}
          aria-label="More actions"
          id={`${id}-button`}
          aria-haspopup="menu"
          aria-controls={anchor ? `${id}-menu` : undefined}
          aria-expanded={anchor ? "true" : undefined}
        >
          <MoreHorizontal size={16} />
        </IconButton>
      </Tooltip>
      <PaymentMoreMenu id={id} anchor={anchor} actions={more} onClose={() => setAnchor(null)} />
    </Box>
  );
}
