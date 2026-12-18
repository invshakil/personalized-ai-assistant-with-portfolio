import { auth } from "@/lib/auth";
import { NextRequest } from "next/server";
import { getCategoryBreakdown, parseEntryQuery } from "@/services/money";

/** The Ledger's "By category" view: the same filters as the list, summed per category. */
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const data = await getCategoryBreakdown(parseEntryQuery(new URL(req.url).searchParams));
  return Response.json({ data });
}
