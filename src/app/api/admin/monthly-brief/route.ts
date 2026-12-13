import { auth } from "@/lib/auth";
import { getMonthlyBrief } from "@/services/admin";
import { requestedMonth } from "./month";

export async function GET(req: Request) {
  const session = await auth();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const month = requestedMonth(req.url);
  if ("error" in month) return Response.json({ error: month.error }, { status: 400 });

  const data = await getMonthlyBrief(month);
  return Response.json({ data });
}
