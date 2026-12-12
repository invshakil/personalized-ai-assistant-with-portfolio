import { BadgePercent, Download, FileDown, ReceiptText, Trash2, Wallet } from "lucide-react";
import type { MenuAction } from "./PaymentMoreMenu";
import type { PaymentRowActionButtonsProps } from "./PaymentRowActionButtons";

/**
 * A payment row's rarer actions, in menu order. Apply advance shows only when
 * there is an advance to use and something owed; receipts only once issued.
 */
export function paymentMenuActions(props: PaymentRowActionButtonsProps): MenuAction[] {
  const { payment: p } = props;
  const receipt = `/api/admin/property/payments/${p.id}/receipt`;
  return [
    ...(p.advanceBalance > 0 && p.balance > 0
      ? [{ label: "Apply advance", icon: Wallet, onClick: () => props.onApplyAdvance(p) }]
      : []),
    {
      label: "One-off charges (maintenance, repairs)",
      icon: ReceiptText,
      onClick: () => props.onManageCharges(p),
    },
    {
      label: "Vouchers (discount or reimbursement)",
      icon: BadgePercent,
      onClick: () => props.onManageVouchers(p),
    },
    ...(p.receiptNumber
      ? [
          { label: `Receipt ${p.receiptNumber}`, icon: Download, href: receipt },
          { label: "Tenant copy", icon: FileDown, href: `${receipt}?copy=tenant` },
        ]
      : []),
    {
      label: "Delete payment record",
      icon: Trash2,
      danger: true,
      onClick: () => props.onDelete(p.id, p.tenantName),
    },
  ];
}
