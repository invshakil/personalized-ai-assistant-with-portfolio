# Ledger reports come in four PRs (#28)

**Pinned accounts, category groups and a by-category Ledger view are built in this order, one PR each, after Ledger paging** (Shakil, 18 Dec 2026).

1. **Ledger paging** (#28): 100 entries a page, totals from the server.
2. **Pinned accounts:** a pin toggle on the Accounts page. Pinned accounts sort first in every Account type → Account picker (the shared rule in `src/lib/accountPicker.ts`), on the Accounts page and in the Ledger's account filter. Pinning only orders; the type default still pre-selects.
3. **Category groups:** named groups, and a category can be in any number of them. The Categories page manages them; the Ledger and the AI ledger tools filter by them.
4. **By-category view:** a "History | By category" switch on the Ledger. By category shows one row per category with its total, entry count, first and last date and share, grouped under each selected group with a subtotal, and a subtotal per currency.

- **Why:** most categories belong to the house construction, and picking them one by one for a report is slow. Groups make that one pick, and a by-category view answers "what did it cost, by category" from the Ledger's own filters.
- **Instead of:** pinning by usage, which reorders the lists under you; one parent per category, which can't put a category in two groups; saved filter presets, which only the Ledger could use; and converting everything to BDT in the report, which the stored rates could make look exact when it isn't.
- **How each PR lands:** fresh subagents review and audit it, the findings are fixed, CI goes green, then it is merged and the next one starts.
