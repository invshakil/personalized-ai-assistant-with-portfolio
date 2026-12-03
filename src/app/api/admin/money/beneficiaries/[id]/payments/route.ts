import { auth } from "@/lib/auth";
import { NextRequest } from "next/server";
import { withApiError } from "@/lib/apiRoute";
import { recordPayment } from "@/services/money";

const optionalId = (v: unknown): string | null => (typeof v === "string" && v ? v : null);
const optionalNumber = (v: unknown): number | null => (v == null || v === "" ? null : Number(v));

// POST /api/admin/money/beneficiaries/:id/payments — a payment to or from the
// person, optionally against a loan, with an optional fee and loan discount.
export const POST = withApiError(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await auth();
    if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const raw: unknown = await req.json();
    if (!raw || typeof raw !== "object") {
      return Response.json({ error: "Invalid body" }, { status: 400 });
    }
    const body = raw as Record<string, unknown>;
    if (body.amount == null || typeof body.date !== "string" || !body.date) {
      return Response.json({ error: "amount and date are required" }, { status: 400 });
    }
    if (body.direction && body.direction !== "DEBIT" && body.direction !== "CREDIT") {
      return Response.json({ error: "direction must be DEBIT or CREDIT" }, { status: 400 });
    }
    const data = await recordPayment({
      beneficiaryId: id,
      amount: Number(body.amount),
      date: body.date,
      obligationId: optionalId(body.obligationId),
      direction: body.direction === "CREDIT" ? "CREDIT" : "DEBIT",
      accountId: optionalId(body.accountId),
      categoryId: optionalId(body.categoryId),
      description: typeof body.description === "string" ? body.description : null,
      notes: typeof body.notes === "string" ? body.notes : null,
      fee: optionalNumber(body.fee) ?? undefined,
      discount: optionalNumber(body.discount),
    });
    return Response.json({ data }, { status: 201 });
  }
);
