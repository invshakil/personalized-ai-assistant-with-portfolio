-- Data repair: services left active on tenants who have already left.
-- Deactivating a tenant, an expired lease and a handover during payment
-- generation used to leave the tenant's services running, so the services page
-- counted past tenants. End each one on the tenant's move-out date (never before
-- the service started), or now if the tenant has no move-out date. A service
-- that already had an earlier end date keeps it. Prisma stores times in UTC.
UPDATE "TenantService" AS ts
SET "isActive" = false,
    "endDate" = LEAST(
      ts."endDate",
      GREATEST(ts."startDate", COALESCE(t."moveOutDate", NOW() AT TIME ZONE 'UTC'))
    ),
    "updatedAt" = NOW() AT TIME ZONE 'UTC'
FROM "Tenant" AS t
WHERE ts."tenantId" = t."id"
  AND ts."isActive" = true
  AND t."isActive" = false;
