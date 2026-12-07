// What leaving does to a tenant's services and bills, deleting a past external
// member, and the service revenue report. node:test via tsx, local DB,
// self-cleaning: every record is named "zz-test-svc-…".
//
// Run: node --import tsx --test src/services/property/__tests__/tenantLeaving.test.ts
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { db } from "@/lib/db";
import {
  activateTenant,
  deactivateTenant,
  deleteExternalMember,
  generatePayments,
  getServiceRevenue,
  getServices,
} from "@/services/property";
import { endTenantServices } from "@/services/property/tenantLeaving";

const TAG = `zz-test-svc-${Date.now()}`;
const now = new Date();
const thisMonth = { month: now.getMonth() + 1, year: now.getFullYear() };
const shift = (n: number) => {
  const x = new Date(now.getFullYear(), now.getMonth() + n, 1);
  return { month: x.getMonth() + 1, year: x.getFullYear() };
};

let serviceId = "";

async function purge() {
  const tenants = await db.tenant.findMany({
    where: { name: { startsWith: "zz-test-svc-" } },
    select: { id: true },
  });
  const ids = tenants.map((t) => t.id);
  if (ids.length) {
    await db.payment.deleteMany({ where: { tenantId: { in: ids } } });
    await db.tenantService.deleteMany({ where: { tenantId: { in: ids } } });
    await db.tenant.deleteMany({ where: { id: { in: ids } } });
  }
  await db.addOnService.deleteMany({ where: { name: { startsWith: "zz-test-svc-" } } });
  await db.unit.deleteMany({ where: { unitNumber: { startsWith: "zz-test-svc-" } } });
}

async function member(suffix: string, opts: { external?: boolean; unitId?: string } = {}) {
  const tenant = await db.tenant.create({
    data: {
      name: `${TAG}-${suffix}`,
      isExternal: opts.external ?? true,
      unitId: opts.unitId ?? null,
      moveInDate: new Date(now.getFullYear() - 1, 0, 1),
    },
  });
  await db.tenantService.create({
    data: { tenantId: tenant.id, serviceId, monthlyFee: 500, startDate: tenant.moveInDate },
  });
  return tenant.id;
}

const bill = (tenantId: string, at: { month: number; year: number }, paid = 0) =>
  db.payment.create({
    data: {
      tenantId,
      ...at,
      rentDue: 500,
      amountPaid: paid,
      status: paid >= 500 ? "PAID" : paid > 0 ? "PARTIAL" : "PENDING",
    },
  });

const countedOn = async () =>
  (await getServices()).find((s) => s.id === serviceId)?.assignedCount ?? -1;

before(async () => {
  await purge();
  serviceId = (await db.addOnService.create({ data: { name: `${TAG}-wifi` } })).id;
});

after(async () => {
  await purge();
  await db.$disconnect();
});

test("deactivating a tenant ends their services, and the page stops counting them", async () => {
  const id = await member("leaver");
  assert.equal(await countedOn(), 1);
  await deactivateTenant(id);
  const rows = await db.tenantService.findMany({ where: { tenantId: id } });
  assert.equal(rows[0].isActive, false);
  assert.ok(rows[0].endDate);
  assert.equal(await countedOn(), 0);
});

test("a past tenant's leftover active service isn't counted", async () => {
  const id = await member("stale");
  await db.tenant.update({ where: { id }, data: { isActive: false, tenantStatus: "PAST" } });
  assert.equal(await countedOn(), 0);
});

test("an external member who leaves loses unpaid bills from this month on, not paid or older ones", async () => {
  const id = await member("ext-bills");
  const older = await bill(id, shift(-1));
  await bill(id, thisMonth);
  await bill(id, shift(1));
  const paid = await bill(id, shift(2), 500);
  await deactivateTenant(id);
  const left = (await db.payment.findMany({ where: { tenantId: id } })).map((p) => p.id).sort();
  assert.deepEqual(left, [older.id, paid.id].sort());
});

test("a resident who leaves still owes this month's bill", async () => {
  const unit = await db.unit.create({
    data: { unitNumber: `${TAG}-U`, floor: "Test", monthlyRent: 1000, isOccupied: true },
  });
  const id = await member("resident", { external: false, unitId: unit.id });
  await bill(id, thisMonth);
  await deactivateTenant(id);
  assert.equal(await db.payment.count({ where: { tenantId: id } }), 1);
});

test("payment generation drops a past external member's unpaid bill for the month", async () => {
  const at = { month: 6, year: 2098 };
  const id = await member("ext-generate");
  await db.tenant.update({
    where: { id },
    data: { isActive: false, tenantStatus: "PAST", moveOutDate: new Date(2098, 5, 10) },
  });
  await bill(id, at);
  await generatePayments(at.month, at.year);
  assert.equal(await db.payment.count({ where: { tenantId: id } }), 0);
});

test("deleting a member is refused while active, for a resident, and with money on a bill", async () => {
  const active = await member("del-active");
  await assert.rejects(deleteExternalMember(active), /past before deleting/);

  const resident = await member("del-resident", { external: false });
  await db.tenant.update({ where: { id: resident }, data: { isActive: false } });
  await assert.rejects(deleteExternalMember(resident), /Only external members/);

  const withMoney = await member("del-money");
  await bill(withMoney, shift(-1), 200);
  await db.tenant.update({ where: { id: withMoney }, data: { isActive: false } });
  await assert.rejects(deleteExternalMember(withMoney), /money recorded/);
  assert.equal(await db.tenant.count({ where: { id: withMoney } }), 1);
});

test("deleting a past external member with no money removes them and their records", async () => {
  const id = await member("del-ok");
  await bill(id, shift(-1));
  await db.tenant.update({ where: { id }, data: { isActive: false } });
  const res = await deleteExternalMember(id);
  assert.equal(res.deleted, true);
  assert.equal(await db.tenant.count({ where: { id } }), 0);
  assert.equal(await db.payment.count({ where: { tenantId: id } }), 0);
  assert.equal(await db.tenantService.count({ where: { tenantId: id } }), 0);
});

test("the revenue report bills each month a member had the service", async () => {
  const id = await member("revenue");
  const from = new Date(now.getFullYear(), now.getMonth() - 2, 1);
  const iso = (x: Date) =>
    `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  // Every other member on this service has left by now; only this one bills.
  await db.tenantService.updateMany({
    where: { serviceId, tenantId: { not: id } },
    data: { isActive: false, endDate: new Date(2000, 0, 1) },
  });
  const report = await getServiceRevenue({ from: iso(from), to: iso(now) });
  const row = report.services.find((s) => s.id === serviceId);
  assert.equal(report.months.length, 3);
  assert.deepEqual(row?.byMonth, [500, 500, 500]);
  assert.equal(row?.total, 1500);
});

test("re-activating a tenant brings back the services they had when they left", async () => {
  const id = await member("comeback");
  // One assignment per tenant and service, so the earlier one is on another service.
  const other = (await db.addOnService.create({ data: { name: `${TAG}-laundry` } })).id;
  const earlier = await db.tenantService.create({
    data: {
      tenantId: id,
      serviceId: other,
      monthlyFee: 300,
      startDate: new Date(now.getFullYear() - 1, 0, 1),
      endDate: new Date(now.getFullYear() - 1, 5, 30),
      isActive: false,
    },
  });
  await deactivateTenant(id);
  await activateTenant(id);
  const rows = await db.tenantService.findMany({ where: { tenantId: id } });
  const reopened = rows.find((r) => r.id !== earlier.id);
  assert.equal(reopened?.isActive, true);
  assert.equal(reopened?.endDate, null);
  // A service that had ended before they left stays ended.
  assert.equal(rows.find((r) => r.id === earlier.id)?.isActive, false);
});

test("ending services keeps an end date that was already earlier", async () => {
  const id = await member("early-end");
  const early = new Date(now.getFullYear() - 1, 2, 31);
  await db.tenantService.updateMany({ where: { tenantId: id }, data: { endDate: early } });
  await endTenantServices(id, now);
  const row = await db.tenantService.findFirst({ where: { tenantId: id } });
  assert.equal(row?.isActive, false);
  assert.equal(row?.endDate?.getTime(), early.getTime());
});

test("deleting a member is refused while they hold an unsettled advance", async () => {
  const id = await member("del-advance");
  await db.tenant.update({
    where: { id },
    data: { isActive: false, advancePaid: true, advanceAmount: 1000, advanceSettled: false },
  });
  await assert.rejects(deleteExternalMember(id), /advance/);
  assert.equal(await db.tenant.count({ where: { id } }), 1);
});

test("a scheduled tenant's service is listed but not counted", async () => {
  const id = await member("scheduled");
  await db.tenant.update({ where: { id }, data: { tenantStatus: "FUTURE" } });
  const service = (await getServices()).find((s) => s.id === serviceId);
  assert.equal(service?.tenants.find((t) => t.tenantId === id)?.scheduled, true);
  assert.equal(service?.tenants.filter((t) => !t.scheduled).length, service?.assignedCount);
});

test("an external member's expired lease drops their later unpaid bills", async () => {
  const id = await member("ext-lease");
  await db.tenant.update({
    where: { id },
    data: { tenantStatus: "CURRENT", leaseEndDate: new Date(2098, 3, 15) },
  });
  await bill(id, { month: 5, year: 2098 });
  await generatePayments(6, 2098);
  assert.equal(await db.payment.count({ where: { tenantId: id, year: 2098, month: 5 } }), 0);
  const tenant = await db.tenant.findUnique({ where: { id } });
  assert.equal(tenant?.isActive, false);
});

test("the revenue report doesn't bill an external member for the month they leave", async () => {
  const own = (await db.addOnService.create({ data: { name: `${TAG}-parking` } })).id;
  const id = await member("rev-leaver");
  await db.tenantService.updateMany({ where: { tenantId: id }, data: { serviceId: own } });
  await deactivateTenant(id);
  const report = await getServiceRevenue({ period: "this_month" });
  assert.equal(report.services.find((s) => s.id === own)?.total, 0);
});

test("last 3 months is three calendar months, ending this one", async () => {
  const report = await getServiceRevenue({ period: "last_3_months" });
  assert.equal(report.months.length, 3);
  const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  assert.equal(report.months[2], key);
});

test("a period longer than 20 years is refused", async () => {
  await assert.rejects(getServiceRevenue({ from: "1900-01-01" }), /20 years/);
  await assert.rejects(getServiceRevenue({ from: "not-a-date" }), /must be dates/);
});
