import { useCallback, useState } from "react";
import { moneyApi } from "@/lib/api/money";
import type { MoneyAccountRow } from "@/types";

/**
 * Pin or unpin an account. Pinned accounts sort first on this page and in
 * every account picker, so the list reloads to show the new order.
 */
export function useAccountPin(onChanged: () => Promise<void>, onError: (message: string) => void) {
  const [pinningId, setPinningId] = useState<string | null>(null);

  const togglePin = useCallback(
    async (a: MoneyAccountRow) => {
      setPinningId(a.id);
      try {
        await moneyApi.updateAccount(a.id, { isPinned: !a.isPinned });
        await onChanged();
      } catch (e: unknown) {
        onError(e instanceof Error ? e.message : "Failed to update the pin");
      } finally {
        setPinningId(null);
      }
    },
    [onChanged, onError]
  );

  return { togglePin, pinningId };
}
