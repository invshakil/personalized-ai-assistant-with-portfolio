# The Ledger serves 100 entries a page (#28)

**The Ledger loads one page of 100 entries at a time, and the server works out the entry count and the income, expense and net totals over every matching entry** (Shakil, 18 Dec 2026).

- **Why:** with "All time" picked, the page downloaded and drew every entry and added the totals up in the browser, and it hung. The totals have to stay exact whatever page is shown, so they come from one sum query on the server instead of from the rows on screen.
- **The page is in the URL** as `?page=`, like the other Ledger filters. Any filter or sort change goes back to page 1. A page past the end serves the last page.
- **Callers that want the whole list keep it.** `GET /api/admin/money/entries` returns the old array when the query has no `page`, so the Accounts page, the AI ledger tool and the exports are unchanged. Exports still hold every matching entry, not just the page.
- **Every sort ends on the entry id,** so entries that tie on date or amount keep one fixed order and a page boundary never repeats or skips one.
- **Instead of:** infinite scroll, which makes "how far through am I" and deep links harder; and a page size the user picks, which nobody asked for. The server caps any page at 500.
