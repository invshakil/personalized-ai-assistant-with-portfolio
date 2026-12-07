import { auth } from "@/lib/auth";
import { NextRequest } from "next/server";
import { deleteExternalMember, getTenant, updateTenant } from "@/services/property";
import { withApiError } from "@/lib/apiRoute";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const data = await getTenant(id);
  if (!data) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ data });
}

export const PUT = withApiError(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await auth();
    if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const body = await req.json();
    const data = await updateTenant(id, body);
    return Response.json({ data });
  }
);

// DELETE /api/admin/property/tenants/:id — permanently delete a past external
// member. The service refuses residents, active members and anyone with money
// recorded on a bill.
export const DELETE = withApiError(
  async (_req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await auth();
    if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const data = await deleteExternalMember(id);
    return Response.json({ data });
  }
);
