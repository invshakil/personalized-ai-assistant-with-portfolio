# Ledger paging (#28)

Signed in with the local admin login, on `yarn dev`. Reads only; nothing is saved.

1. **All time loads:** on `/admin/money/entries`, pick "All time" in the period filter. The page loads in a few seconds with at most 100 rows, and "Showing 1–100 of <n>" with page buttons under the table.
2. **Totals cover every page:** note the Entries count and the Income and Expense figures above the table. Go to page 2. The figures stay the same and the URL gets `?page=2`.
3. **Filters reset the page:** on page 2, pick an account or type in the search box. The table goes back to page 1 and the URL loses `page`.
4. **Sorting pages cleanly:** sort by Amount, then step through two pages. No entry shows on both pages.
5. **Export is the whole list:** with "All time" picked, export CSV. The file has every matching entry (the Entries count), not just 100.

- **Must not happen:** totals that change between pages; an empty table on a page number typed past the end (it shows the last page); the Accounts page's per-account entries list changing.
- **Records:** none; this test only reads.
