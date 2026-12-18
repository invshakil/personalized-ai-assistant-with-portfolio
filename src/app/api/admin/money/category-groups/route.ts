import { auth } from "@/lib/auth";
import { NextRequest } from "next/server";
import { getCategoryGroups, createCategoryGroup } from "@/services/money";
import { withApiError } from "@/lib/apiRoute";

export async function GET() {
  const session = await auth();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const data = await getCategoryGroups();
  return Response.json({ data });
}

export const POST = withApiError(async (req: NextRequest) => {
  const session = await auth();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await req.json();
  if (!body || typeof body !== "object") {
    return Response.json({ error: "Expected a JSON object" }, { status: 400 });
  }
  const { name, categoryIds } = body as { name?: unknown; categoryIds?: unknown };
  const data = await createCategoryGroup({ name, categoryIds });
  return Response.json({ data }, { status: 201 });
});
