// Money Manager — category groups. A group is a named set of categories
// ("Renovation") that the Ledger and its reports can filter by in one
// pick. A category can be in any number of groups, and a group can mix income
// and expense categories: totals keep the two apart by each entry's direction.
import { db } from "@/lib/db";
import { Prisma } from "@prisma/client";
import type { MoneyCategoryGroupRow } from "@/types";

const MAX_NAME = 80;

function cleanName(name: unknown): string {
  const n = typeof name === "string" ? name.trim() : "";
  if (!n) throw new Error("A group needs a name.");
  if (n.length > MAX_NAME) throw new Error(`A group name can be at most ${MAX_NAME} characters.`);
  return n;
}

/** Only string ids, once each. Anything else in a request body is dropped. */
function cleanIds(ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  return [...new Set(ids.filter((x): x is string => typeof x === "string" && x.length > 0))];
}

/** Every id must name a real category, or the save is refused with the count missing. */
async function assertCategoriesExist(ids: string[]) {
  if (ids.length === 0) return;
  const found = await db.moneyCategory.count({ where: { id: { in: ids } } });
  if (found !== ids.length) {
    throw new Error(`${ids.length - found} of the chosen categories no longer exist.`);
  }
}

/** A duplicate name comes back from Postgres as P2002: say it in words. */
function nameTaken(e: unknown): never {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
    throw new Error("A group with that name already exists.");
  }
  throw e;
}

type GroupWithCategories = Prisma.MoneyCategoryGroupGetPayload<{
  include: { categories: { select: { id: true } } };
}>;

const serialize = (g: GroupWithCategories): MoneyCategoryGroupRow => ({
  id: g.id,
  name: g.name,
  categoryIds: g.categories.map((c) => c.id),
});

const WITH_CATEGORIES = { categories: { select: { id: true } } } as const;

export async function getCategoryGroups(): Promise<MoneyCategoryGroupRow[]> {
  const groups = await db.moneyCategoryGroup.findMany({
    orderBy: { name: "asc" },
    include: WITH_CATEGORIES,
  });
  return groups.map(serialize);
}

export interface CategoryGroupInput {
  name?: unknown;
  categoryIds?: unknown;
}

export async function createCategoryGroup(input: CategoryGroupInput) {
  const name = cleanName(input.name);
  const ids = cleanIds(input.categoryIds);
  await assertCategoriesExist(ids);
  try {
    const g = await db.moneyCategoryGroup.create({
      data: { name, categories: { connect: ids.map((id) => ({ id })) } },
      include: WITH_CATEGORIES,
    });
    return serialize(g);
  } catch (e) {
    return nameTaken(e);
  }
}

/** Rename and/or replace the category list. A list that is given replaces the old one. */
export async function updateCategoryGroup(id: string, input: CategoryGroupInput) {
  const name = input.name === undefined ? undefined : cleanName(input.name);
  const ids = input.categoryIds === undefined ? undefined : cleanIds(input.categoryIds);
  if (ids) await assertCategoriesExist(ids);
  try {
    const g = await db.moneyCategoryGroup.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(ids && { categories: { set: ids.map((cid) => ({ id: cid })) } }),
      },
      include: WITH_CATEGORIES,
    });
    return serialize(g);
  } catch (e) {
    return nameTaken(e);
  }
}

/** Deleting a group never touches its categories or their entries. */
export async function deleteCategoryGroup(id: string) {
  await db.moneyCategoryGroup.delete({ where: { id } });
  return { deleted: true };
}

/** The category ids in any of these groups: what a group filter means. */
export async function categoryIdsInGroups(groupIds: string[]): Promise<string[]> {
  if (groupIds.length === 0) return [];
  const rows = await db.moneyCategory.findMany({
    where: { groups: { some: { id: { in: groupIds } } } },
    select: { id: true },
  });
  return rows.map((r) => r.id);
}
