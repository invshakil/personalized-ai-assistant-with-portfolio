/* A person's payment statement PDF: dated payments and discounts, with totals. */
import { renderToBuffer } from "@react-pdf/renderer";
import { ListDocument, pdfAmount, pdfDate, type Business } from "@/services/finance/pdfKit";
import type { BeneficiaryDetail } from "@/types";
import {
  personStatementLines,
  personStatementTotals,
  type StatementLineKind,
} from "./personStatement";

const KIND_LABEL: Record<StatementLineKind, string> = {
  PAID: "I paid",
  RECEIVED: "They paid me",
  DISCOUNT: "Discount",
  FORGIVEN: "Forgiven",
};

export async function renderPersonStatementPdf(input: {
  detail: BeneficiaryDetail;
  business: Business;
}): Promise<Buffer> {
  const { detail } = input;
  const lines = personStatementLines(detail);
  const t = personStatementTotals(lines, detail);

  const totals = [
    ...t.paid.map((p) => ({
      label: `I paid (${p.currency})`,
      value: pdfAmount(p.amount, p.currency),
    })),
    ...t.received.map((r) => ({
      label: `They paid me (${r.currency})`,
      value: pdfAmount(r.amount, r.currency),
    })),
    ...(t.discounted > 0
      ? [{ label: "Discounts on what I owe", value: pdfAmount(t.discounted) }]
      : []),
    ...(t.forgiven > 0
      ? [{ label: "Forgiven of what they owe", value: pdfAmount(t.forgiven) }]
      : []),
    { label: "I still owe them", value: pdfAmount(t.stillOwedByMe) },
    ...(t.stillOwedToMe > 0
      ? [{ label: "They still owe me", value: pdfAmount(t.stillOwedToMe) }]
      : []),
  ];

  return renderToBuffer(
    <ListDocument
      business={input.business}
      docType="Payment Statement"
      generatedAt={pdfDate(new Date().toISOString())}
      subtitle={detail.relationship ? `${detail.name} (${detail.relationship})` : detail.name}
      columns={[
        { label: "Date", flex: 1.2 },
        { label: "Type", flex: 1.1 },
        { label: "Account", flex: 1.5 },
        { label: "Details", flex: 2.6 },
        { label: "Amount", flex: 1.6, align: "right" },
      ]}
      rows={lines.map((l) => [
        pdfDate(l.date),
        KIND_LABEL[l.kind],
        l.account ?? "—",
        l.details,
        pdfAmount(l.amount, l.currency),
      ])}
      totals={totals}
      footerNote={`A discount lowers what is owed without any money changing hands — ${input.business.name}`}
    />
  );
}
