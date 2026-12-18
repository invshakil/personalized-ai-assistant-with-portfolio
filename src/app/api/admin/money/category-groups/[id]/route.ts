import { auth } from "@/lib/auth";
import { NextRequest } from "next/server";
import { updateCategoryGroup, deleteCategoryGroup } from "@/services/money";
import { withApiError } from "@/lib/apiRoute";

export const PUT = withApiError(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await auth();
    if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const body: unknown = await req.json();
    if (!body || typeof body !== "object") {
      return Response.json({ error: "Expected a JSON object" }, { status: 400 });
    }
    // Only these two fields; the service checks their types.
    const { name, categoryIds } = body as { name?: unknown; categoryIds?: unknown };
    const data = await updateCategoryGroup(id, { name, categoryIds });
    return Response.json({ data });
  }
);

export const DELETE = withApiError(
  async (_req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await auth();
    if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const data = await deleteCategoryGroup(id);
    return Response.json({ data });
  }
);
