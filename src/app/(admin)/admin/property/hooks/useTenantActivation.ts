import { propertyApi } from "@/lib/api/property";

export function useTenantActivation(
  openConfirm: (
    title: string,
    message: string,
    onConfirm: () => Promise<void>,
    opts?: { confirmLabel?: string; confirmColor?: "error" | "warning" | "success" | "primary" }
  ) => void,
  reloadUnits: () => Promise<void>,
  reloadInactive: () => Promise<void>
) {
  function deactivateTenant(id: string, name: string) {
    openConfirm(
      "Deactivate Tenant",
      `Are you sure you want to deactivate ${name}? They will be unassigned from their unit, and their services end today.`,
      async () => {
        await propertyApi.deactivateTenant(id);
        await reloadUnits();
      },
      { confirmLabel: "Deactivate", confirmColor: "error" }
    );
  }

  function activateTenant(id: string, name: string) {
    openConfirm(
      "Re-activate Tenant",
      `Re-activate ${name}? Their record will be restored as active, with the services they had when they left. You can then assign them to a unit.`,
      async () => {
        await propertyApi.activateTenant(id);
        await reloadInactive();
        await reloadUnits();
      },
      { confirmLabel: "Re-activate", confirmColor: "success" }
    );
  }

  function deleteExternalMember(id: string, name: string) {
    openConfirm(
      "Delete member permanently",
      `Delete ${name} for good? Their unpaid bills, services and documents are deleted too, and this can't be undone. A member with money recorded on a bill, or an advance not yet settled, can't be deleted.`,
      async () => {
        await propertyApi.deleteExternalMember(id);
        await reloadInactive();
      },
      { confirmLabel: "Delete", confirmColor: "error" }
    );
  }

  return { deactivateTenant, activateTenant, deleteExternalMember };
}
