import { auth } from "@/lib/auth";
import { NextRequest } from "next/server";
import { withApiError } from "@/lib/apiRoute";
import { applyDiscount } from "@/services/money";

// POST /api/admin/money/beneficiaries/:id/discounts — take part of a loan's
// balance off without any money moving. Body: { obligationId, amount, date, notes? }.
export const POST = withApiError(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await auth();
    if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const body: unknown = await req.json();
    if (!body || typeof body !== "object") {
      return Response.json({ error: "Invalid body" }, { status: 400 });
    }
    const { obligationId, amount, date, notes } = body as Record<string, unknown>;
    if (typeof obligationId !== "string" || !obligationId || amount == null || !date) {
      return Response.json(
        { error: "obligationId, amount and date are required" },
        { status: 400 }
      );
    }
    if (typeof date !== "string" || Number.isNaN(new Date(date).getTime())) {
      return Response.json({ error: "date must be a valid date" }, { status: 400 });
    }
    const data = await applyDiscount({
      beneficiaryId: id,
      obligationId,
      amount: Number(amount),
      date,
      notes: typeof notes === "string" ? notes : null,
    });
    return Response.json({ data }, { status: 201 });
  }
);
