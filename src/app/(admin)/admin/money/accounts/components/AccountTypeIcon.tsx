import { Box } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { CreditCard, Landmark, Smartphone, Wallet, Coins, type LucideIcon } from "lucide-react";
import type { MoneyAccountRow } from "@/types";

const ICON: Record<MoneyAccountRow["type"], LucideIcon> = {
  CASH: Wallet,
  BANK: Landmark,
  MOBILE_WALLET: Smartphone,
  CREDIT_CARD: CreditCard,
  OTHER: Coins,
};

/** A small icon well that says what kind of account a row is at a glance. */
export default function AccountTypeIcon({ type }: { type: MoneyAccountRow["type"] }) {
  const Icon = ICON[type] ?? Coins;
  const card = type === "CREDIT_CARD";
  return (
    <Box
      aria-hidden
      sx={(t) => {
        const c = card ? t.palette.error.main : t.palette.primary.main;
        return {
          width: 30,
          height: 30,
          flexShrink: 0,
          borderRadius: 1.5,
          display: "grid",
          placeItems: "center",
          bgcolor: alpha(c, t.palette.mode === "dark" ? 0.18 : 0.1),
          color: c,
        };
      }}
    >
      <Icon size={16} />
    </Box>
  );
}
