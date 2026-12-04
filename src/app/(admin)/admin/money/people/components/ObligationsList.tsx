import { Typography } from "@mui/material";
import type { ObligationRow } from "@/types";
import ObligationCard from "./ObligationCard";
import type { DiscountControls } from "../types";

interface Props {
  obligations: ObligationRow[];
  addDueId: string | null;
  addDueAmount: string;
  addDueSaving: boolean;
  onStartAddDue: (id: string) => void;
  onCancelAddDue: () => void;
  onAddDueAmountChange: (value: string) => void;
  onAddToDue: (o: ObligationRow) => void;
  editObId: string | null;
  editAmount: string;
  editSaving: boolean;
  onStartEdit: (o: ObligationRow) => void;
  onCancelEdit: () => void;
  onEditAmountChange: (value: string) => void;
  onSaveObligation: (o: ObligationRow) => void;
  onDeleteObligation: (o: ObligationRow) => void;
  discount: DiscountControls;
}

export default function ObligationsList({
  obligations,
  addDueId,
  addDueAmount,
  addDueSaving,
  onStartAddDue,
  onCancelAddDue,
  onAddDueAmountChange,
  onAddToDue,
  editObId,
  editAmount,
  editSaving,
  onStartEdit,
  onCancelEdit,
  onEditAmountChange,
  onSaveObligation,
  onDeleteObligation,
  discount,
}: Props) {
  if (obligations.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        None yet.
      </Typography>
    );
  }

  return (
    <>
      {obligations.map((o) => (
        <ObligationCard
          key={o.id}
          obligation={o}
          isAddingDue={addDueId === o.id}
          addDueAmount={addDueAmount}
          addDueSaving={addDueSaving}
          onStartAddDue={onStartAddDue}
          onCancelAddDue={onCancelAddDue}
          onAddDueAmountChange={onAddDueAmountChange}
          onAddToDue={onAddToDue}
          isEditing={editObId === o.id}
          editAmount={editAmount}
          editSaving={editSaving}
          onStartEdit={onStartEdit}
          onCancelEdit={onCancelEdit}
          onEditAmountChange={onEditAmountChange}
          onSaveObligation={onSaveObligation}
          onDeleteObligation={onDeleteObligation}
          discount={discount}
        />
      ))}
    </>
  );
}
