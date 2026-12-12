import { Document, Page, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { auth } from "@/lib/auth";
import { getMonthlyBrief } from "@/services/admin";
import { s, pdfDate, pdfMoney, pdfResponse } from "@/services/finance/pdfKit";
import { briefHeadlines } from "@/lib/monthlyBriefModel";
import { isCrossSiteRequest } from "@/services/_shared/listQuery";
import { requestedMonth } from "../month";

// The standard PDF fonts have no ৳ glyph.
const plain = (text: string) => text.replaceAll("৳", "BDT ");

const COL = { flex: 1, textAlign: "right" as const };

function Compare(props: {
  title: string;
  heads: [string, string, string];
  rows: { label: string; values: [number, number | null, number | null] }[];
}) {
  return (
    <View>
      <Text style={s.sectionTitle}>{props.title}</Text>
      <View style={s.th}>
        <Text style={[s.thText, { flex: 1.4 }]}> </Text>
        {props.heads.map((h) => (
          <Text key={h} style={[s.thText, COL]}>
            {h}
          </Text>
        ))}
      </View>
      {props.rows.map((r) => (
        <View style={s.tr} key={r.label}>
          <Text style={[s.trText, { flex: 1.4 }]}>{r.label}</Text>
          {r.values.map((v, i) => (
            <Text key={i} style={[s.trText, COL]}>
              {v == null ? "No records" : pdfMoney(v)}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

export async function GET(req: Request) {
  const session = await auth();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  // Rendering is costly; another site must not be able to trigger it repeatedly.
  if (isCrossSiteRequest(req.headers)) {
    return Response.json({ error: "Open the PDF from the brief itself" }, { status: 403 });
  }

  const month = requestedMonth(req.url);
  if ("error" in month) return Response.json({ error: month.error }, { status: 400 });

  const b = await getMonthlyBrief(month);
  const heads: [string, string, string] = [b.monthLabel, b.previousLabel, b.lastYearLabel];
  // A comparison month with nothing recorded says so, rather than a 0 that
  // would read as growth.
  const trio = <T,>(
    c: { current: T; previous: T | null; lastYear: T | null },
    pick: (x: T) => number
  ): [number, number | null, number | null] => [
    pick(c.current),
    c.previous ? pick(c.previous) : null,
    c.lastYear ? pick(c.lastYear) : null,
  ];

  const buffer = await renderToBuffer(
    <Document>
      <Page size="A4" style={s.page}>
        <Text style={s.docType}>
          Monthly brief: {b.monthLabel}
          {b.isCurrentMonth ? " (so far)" : ""}
        </Text>
        <Text style={s.meta}>Generated {pdfDate(new Date().toISOString())}</Text>
        <View style={s.divider} />
        {briefHeadlines(b).map((line) => (
          <Text key={line} style={[s.trText, { marginBottom: 4 }]}>
            • {plain(line)}
          </Text>
        ))}

        <Compare
          title="Business"
          heads={heads}
          rows={[
            { label: "Income", values: trio(b.business, (x) => x.income) },
            { label: "Costs", values: trio(b.business, (x) => x.costs) },
            { label: "Net", values: trio(b.business, (x) => x.net) },
          ]}
        />
        <Compare
          title="Property"
          heads={heads}
          rows={[
            { label: "Rent collected", values: trio(b.property, (x) => x.collected) },
            { label: "From advances", values: trio(b.property, (x) => x.advance) },
            { label: "Expenses", values: trio(b.property, (x) => x.expenses) },
            { label: "Net", values: trio(b.property, (x) => x.net) },
          ]}
        />
        <Compare
          title="Your money"
          heads={heads}
          rows={[
            { label: "Income", values: trio(b.money, (x) => x.income) },
            { label: "Spending", values: trio(b.money, (x) => x.expense) },
            { label: "Savings", values: trio(b.money, (x) => x.savings) },
          ]}
        />

        <Text style={s.sectionTitle}>Spending by category</Text>
        {b.money.categories.slice(0, 8).map((c) => (
          <View style={s.tr} key={c.categoryId}>
            <Text style={[s.trText, { flex: 2 }]}>{c.name}</Text>
            <Text style={[s.trText, COL]}>{pdfMoney(c.total)}</Text>
            <Text style={[s.trText, COL]}>was {pdfMoney(c.previous)}</Text>
          </View>
        ))}

        <Text style={s.sectionTitle}>
          {b.isCurrentMonth ? "Balances today" : `At the end of ${b.monthLabel}`}
        </Text>
        <View style={s.row}>
          <Text style={s.label}>Cash and bank</Text>
          <Text style={s.value}>{pdfMoney(b.balances.cash)}</Text>
        </View>
        <View style={s.row}>
          <Text style={s.label}>Card debt</Text>
          <Text style={s.value}>{pdfMoney(b.balances.cardDebt)}</Text>
        </View>
        <View style={s.row}>
          <Text style={s.label}>
            Rent unpaid on bills up to {b.monthLabel} ({b.property.tenantsOwing}{" "}
            {b.property.tenantsOwing === 1 ? "tenant" : "tenants"})
          </Text>
          <Text style={s.value}>{pdfMoney(b.property.owed)}</Text>
        </View>

        <Text style={s.footer}>
          Business, property and personal figures are kept apart: money taken home is also personal
          income, so adding them would count it twice.
        </Text>
      </Page>
    </Document>
  );

  return pdfResponse(buffer, `monthly-brief-${b.month}.pdf`);
}
