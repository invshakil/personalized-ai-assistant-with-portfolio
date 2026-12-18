import { useCallback, useEffect, useMemo, useState } from "react";
import { moneyApi } from "@/lib/api/money";
import type { MoneyCategoryGroupRow, MoneyCategoryRow } from "@/types";

type OpenConfirm = (
  title: string,
  message: string,
  onConfirm: () => Promise<void>,
  opts?: { confirmLabel?: string; confirmColor?: "error" | "warning" | "success" | "primary" }
) => void;

export interface GroupForm {
  name: string;
  categoryIds: string[];
}

const BLANK: GroupForm = { name: "", categoryIds: [] };

/**
 * The category groups: the list, the add/edit drawer and delete. A group is
 * a named set of categories the Ledger can filter by in one pick.
 */
export function useCategoryGroups(openConfirm: OpenConfirm, categories: MoneyCategoryRow[]) {
  const [groups, setGroups] = useState<MoneyCategoryGroupRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<GroupForm>(BLANK);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The drawer's options say each category's kind: names can repeat across kinds.
  const categoryOptions = useMemo(
    () =>
      categories.map((c) => ({
        value: c.id,
        label: `${c.name} · ${c.kind === "INCOME" ? "Income" : "Expense"}`,
      })),
    [categories]
  );
  const nameById = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const categoryName = useCallback((id: string) => nameById.get(id) ?? "—", [nameById]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setGroups((await moneyApi.listCategoryGroups()) ?? []);
      setLoadError(null);
      setLoaded(true);
    } catch (e: unknown) {
      setLoadError(e instanceof Error ? e.message : "Could not load the groups");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openAdd = () => {
    setEditingId(null);
    setForm(BLANK);
    setError(null);
    setDrawerOpen(true);
  };

  const openEdit = (g: MoneyCategoryGroupRow) => {
    setEditingId(g.id);
    setForm({ name: g.name, categoryIds: g.categoryIds });
    setError(null);
    setDrawerOpen(true);
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const body = { name: form.name.trim(), categoryIds: form.categoryIds };
      if (editingId) await moneyApi.updateCategoryGroup(editingId, body);
      else await moneyApi.createCategoryGroup(body);
      setDrawerOpen(false);
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const remove = (g: MoneyCategoryGroupRow) =>
    openConfirm(
      "Delete group",
      `Delete the group "${g.name}"? Its categories and their entries stay as they are.`,
      async () => {
        await moneyApi.deleteCategoryGroup(g.id);
        await load();
      },
      { confirmLabel: "Delete" }
    );

  return {
    groups,
    loading,
    /** True once the first list has arrived; later reloads keep the card on screen. */
    loaded,
    loadError,
    load,
    categoryOptions,
    categoryName,
    drawerOpen,
    editing: editingId !== null,
    form,
    setForm,
    saving,
    error,
    openAdd,
    openEdit,
    closeDrawer: () => setDrawerOpen(false),
    save,
    remove,
  };
}
