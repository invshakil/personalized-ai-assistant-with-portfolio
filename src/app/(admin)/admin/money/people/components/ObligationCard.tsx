import { Box, Button, Card, Chip, IconButton, Tooltip, Typography } from "@mui/material";
import { BadgePercent, Pencil, Plus, Trash2 } from "lucide-react";
import { fmt } from "../../format";
import type { ObligationDirection, ObligationRow } from "@/types";
import type { DiscountControls } from "../types";
import InlineAmountForm from "./InlineAmountForm";
import ObligationDiscountForm from "./ObligationDiscountForm";

const DIR_LABEL: Record<ObligationDirection, string> = {
  OWED_BY_ME: "I owe them",
  OWED_TO_ME: "They owe me",
};

interface Props {
  obligation: ObligationRow;
  isAddingDue: boolean;
  addDueAmount: string;
  addDueSaving: boolean;
  onStartAddDue: (id: string) => void;
  onCancelAddDue: () => void;
  onAddDueAmountChange: (value: string) => void;
  onAddToDue: (o: ObligationRow) => void;
  isEditing: boolean;
  editAmount: string;
  editSaving: boolean;
  onStartEdit: (o: ObligationRow) => void;
  onCancelEdit: () => void;
  onEditAmountChange: (value: string) => void;
  onSaveObligation: (o: ObligationRow) => void;
  onDeleteObligation: (o: ObligationRow) => void;
  discount: DiscountControls;
}

export default function ObligationCard({
  obligation: o,
  isAddingDue,
  addDueAmount,
  addDueSaving,
  onStartAddDue,
  onCancelAddDue,
  onAddDueAmountChange,
  onAddToDue,
  isEditing,
  editAmount,
  editSaving,
  onStartEdit,
  onCancelEdit,
  onEditAmountChange,
  onSaveObligation,
  onDeleteObligation,
  discount,
}: Props) {
  return (
    <Card sx={{ bgcolor: "background.default", p: 1.5, mb: 1 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Box>
          <Chip
            size="small"
            label={o.type === "LOAN" ? "Loan" : "Recurring"}
            color={o.type === "LOAN" ? "info" : "default"}
            variant="outlined"
            sx={{ mr: 1 }}
          />
          <Typography variant="caption" color="text.secondary">
            {DIR_LABEL[o.direction]} · {fmt(o.amount)}
            {o.type === "RECURRING" && o.frequency ? ` / ${o.frequency}` : ""}
            {o.totalDiscounted > 0 ? ` · ${fmt(o.totalDiscounted)} discounted` : ""}
          </Typography>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
          {o.type === "LOAN" && (
            <Typography
              variant="body2"
              sx={{
                fontWeight: 700,
                mr: 0.5,
                color: o.outstanding > 0 ? "error.main" : "success.main",
              }}
            >
              {o.outstanding > 0 ? `${fmt(o.outstanding)} left` : "settled"}
            </Typography>
          )}
          <Tooltip title="Edit amount">
            <IconButton size="small" onClick={() => onStartEdit(o)}>
              <Pencil size={15} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton size="small" color="error" onClick={() => onDeleteObligation(o)}>
              <Trash2 size={15} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {isEditing ? (
        <InlineAmountForm
          label="Amount (৳)"
          value={editAmount}
          onChange={onEditAmountChange}
          saving={editSaving}
          saveLabel="Save"
          savingLabel="Saving…"
          onSave={() => onSaveObligation(o)}
          onCancel={onCancelEdit}
        />
      ) : o.type !== "LOAN" ? null : isAddingDue ? (
        <InlineAmountForm
          label="Add amount (৳)"
          value={addDueAmount}
          onChange={onAddDueAmountChange}
          saving={addDueSaving}
          saveLabel="Add"
          savingLabel="Adding…"
          onSave={() => onAddToDue(o)}
          onCancel={onCancelAddDue}
        />
      ) : discount.openId === o.id ? (
        <ObligationDiscountForm obligation={o} discount={discount} />
      ) : (
        <Box sx={{ display: "flex", gap: 1, mt: 1, flexWrap: "wrap" }}>
          <Button size="small" startIcon={<Plus size={14} />} onClick={() => onStartAddDue(o.id)}>
            {o.direction === "OWED_BY_ME" ? "Add to due (new purchase)" : "Lend more"}
          </Button>
          {o.outstanding > 0 && (
            <Button
              size="small"
              startIcon={<BadgePercent size={14} />}
              onClick={() => discount.onStart(o)}
            >
              Apply discount
            </Button>
          )}
        </Box>
      )}
    </Card>
  );
}
