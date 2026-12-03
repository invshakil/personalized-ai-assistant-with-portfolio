import { auth } from "@/lib/auth";
import { NextRequest } from "next/server";
import { withApiError } from "@/lib/apiRoute";
import { getBeneficiaryDetail } from "@/services/money";
import { renderPersonStatementPdf } from "@/services/money/personStatementPdf";
import { MAX_PDF_ROWS } from "@/services/money/ledgerExportPdf";
import { isCrossSiteRequest } from "@/services/_shared/listQuery";
import { pdfResponse } from "@/services/finance/pdfKit";
import { getBusinessProfile } from "@/services/admin";

// GET /api/admin/money/beneficiaries/:id/statement — every payment to or from
// this person and every discount on their loans, oldest first, as a PDF.
export const GET = withApiError(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await auth();
    if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

    if (isCrossSiteRequest(req.headers)) {
      return Response.json(
        { error: "Cross-site export requests are not allowed" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const detail = await getBeneficiaryDetail(id);
    if (!detail) return Response.json({ error: "Person not found" }, { status: 404 });

    // Rendering is CPU-bound on the one Node process: cap it like the ledger export.
    const rows = detail.payments.length + detail.discounts.length;
    if (rows > MAX_PDF_ROWS) {
      return Response.json(
        {
          error: `${rows} payments and discounts is too many for a PDF (limit ${MAX_PDF_ROWS}). Export the ledger filtered to this person as CSV instead.`,
        },
        { status: 400 }
      );
    }

    const buffer = await renderPersonStatementPdf({
      detail,
      business: await getBusinessProfile(),
    });
    const stamp = new Date().toISOString().slice(0, 10);
    const slug = detail.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    return pdfResponse(buffer, `payments-${slug || "person"}-${stamp}.pdf`);
  }
);
