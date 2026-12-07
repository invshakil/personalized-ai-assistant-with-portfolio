import { db } from "@/lib/db";
import { toNum, toIso } from "./_serializers";

export async function getServices() {
  const services = await db.addOnService.findMany({
    orderBy: { name: "asc" },
    include: {
      tenants: {
        // Active tenants only: a past tenant's leftover row is left out. A
        // scheduled tenant who hasn't moved in is listed but not counted.
        where: { isActive: true, tenant: { isActive: true } },
        include: {
          tenant: { select: { id: true, tenantCode: true, name: true, tenantStatus: true } },
        },
      },
    },
  });
  return services.map((s) => ({
    id: s.id,
    name: s.name,
    description: s.description,
    isActive: s.isActive,
    assignedCount: s.tenants.filter((ts) => ts.tenant.tenantStatus === "CURRENT").length,
    tenants: s.tenants.map((ts) => ({
      id: ts.id,
      tenantId: ts.tenantId,
      tenantCode: ts.tenant.tenantCode,
      tenantName: ts.tenant.name,
      scheduled: ts.tenant.tenantStatus !== "CURRENT",
      monthlyFee: toNum(ts.monthlyFee),
      startDate: ts.startDate.toISOString(),
      endDate: toIso(ts.endDate),
    })),
  }));
}

export async function createService(name: string, description?: string | null) {
  return db.addOnService.create({
    data: { name, description: description ?? null, isActive: true },
  });
}

export interface UpdateServiceInput {
  name?: string;
  description?: string | null;
  isActive?: boolean;
}

export async function updateService(id: string, input: UpdateServiceInput) {
  if (input.isActive === false) {
    const activeCount = await db.tenantService.count({
      where: { serviceId: id, isActive: true },
    });
    if (activeCount > 0) {
      throw new Error(
        `Cannot deactivate this service: ${activeCount} active tenant subscription${
          activeCount === 1 ? "" : "s"
        } still use it. End those assignments first.`
      );
    }
  }
  return db.addOnService.update({
    where: { id },
    data: {
      ...(input.name && { name: input.name }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.isActive !== undefined && { isActive: input.isActive }),
    },
  });
}

export async function deactivateService(id: string) {
  // Block removal while tenants still actively subscribe to this service.
  const activeCount = await db.tenantService.count({
    where: { serviceId: id, isActive: true },
  });
  if (activeCount > 0) {
    throw new Error(
      `Cannot remove this service: ${activeCount} active tenant subscription${
        activeCount === 1 ? "" : "s"
      } still use it. End those assignments first.`
    );
  }
  return db.addOnService.update({ where: { id }, data: { isActive: false } });
}

export interface AssignServiceInput {
  tenantId: string;
  serviceId: string;
  monthlyFee: number;
  startDate: string;
  notes?: string | null;
}

export async function assignService(input: AssignServiceInput) {
  const { tenantId, serviceId, monthlyFee, startDate, notes } = input;

  // Re-activate and update the fee if a previous subscription exists (ended).
  // A single upsert rather than read-then-branch: the read/write gap could race
  // two assignments into a unique-constraint crash on (tenantId, serviceId).
  const record = await db.tenantService.upsert({
    where: { tenantId_serviceId: { tenantId, serviceId } },
    update: {
      monthlyFee,
      startDate: new Date(startDate),
      endDate: null,
      isActive: true,
      notes: notes ?? null,
    },
    create: {
      tenantId,
      serviceId,
      monthlyFee,
      startDate: new Date(startDate),
      isActive: true,
      notes: notes ?? null,
    },
  });

  return {
    ...record,
    monthlyFee: toNum(record.monthlyFee),
    startDate: record.startDate.toISOString(),
    endDate: toIso(record.endDate),
  };
}

export interface UpdateAssignmentInput {
  monthlyFee?: number;
  endDate?: string | null;
  isActive?: boolean;
  notes?: string | null;
}

export async function updateServiceAssignment(id: string, input: UpdateAssignmentInput) {
  const record = await db.tenantService.update({
    where: { id },
    data: {
      ...(input.monthlyFee != null && { monthlyFee: input.monthlyFee }),
      ...(input.endDate !== undefined && {
        endDate: input.endDate ? new Date(input.endDate) : null,
      }),
      ...(input.isActive !== undefined && { isActive: input.isActive }),
      ...(input.notes !== undefined && { notes: input.notes }),
    },
  });
  return {
    ...record,
    monthlyFee: toNum(record.monthlyFee),
    startDate: record.startDate.toISOString(),
    endDate: toIso(record.endDate),
  };
}

export async function endServiceAssignment(id: string) {
  const record = await db.tenantService.update({
    where: { id },
    data: { isActive: false, endDate: new Date() },
  });
  return {
    ...record,
    monthlyFee: toNum(record.monthlyFee),
    startDate: record.startDate.toISOString(),
    endDate: toIso(record.endDate),
  };
}
