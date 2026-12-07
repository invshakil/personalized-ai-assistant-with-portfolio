import { auth } from "@/lib/auth";
import { NextRequest } from "next/server";
import { getServiceRevenue } from "@/services/property";

// GET /api/admin/property/services/revenue?period=<token>&from=YYYY-MM-DD&to=YYYY-MM-DD
// What each service billed per month over the period (default: this year).
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const sp = req.nextUrl.searchParams;
  const data = await getServiceRevenue({
    period: sp.get("period") ?? undefined,
    from: sp.get("from") ?? undefined,
    to: sp.get("to") ?? undefined,
  });
  return Response.json({ data });
}
