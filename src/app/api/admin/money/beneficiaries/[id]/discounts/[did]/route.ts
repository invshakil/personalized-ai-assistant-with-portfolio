import { auth } from "@/lib/auth";
import { NextRequest } from "next/server";
import { withApiError } from "@/lib/apiRoute";
import { deleteDiscount } from "@/services/money";

// DELETE /api/admin/money/beneficiaries/:id/discounts/:did — undo a discount;
// the loan's balance goes back up by its amount.
export const DELETE = withApiError(
  async (_req: NextRequest, { params }: { params: Promise<{ id: string; did: string }> }) => {
    const session = await auth();
    if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { id, did } = await params;
    const data = await deleteDiscount(id, did);
    return Response.json({ data });
  }
);
