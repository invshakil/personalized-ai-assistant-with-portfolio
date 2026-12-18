# Ledger by category (#31)

Signed in with the local admin login, on `yarn dev`. Reads only, unless you add a test group in step 3.

1. **Switch views:** on `/admin/money/entries`, pick "All time" and use the "By category" switch above the totals. The URL gets `view=categories` and the table becomes one "All categories" section: a row per category with Entries, First, Last, Amount and Share, and a subtotal.
2. **Same numbers:** the Expense figure in the totals strip matches the section's expense subtotal. Click a row: you're back in History, filtered to that category, currency and type, and the entry count above the table matches the row's Entries.
3. **Groups:** create `zz-test-group` on `/admin/money/categories` with two categories, then another `zz-test-group-2` sharing one of them. Pick both in the Ledger's Group filter, in By category. Each group is a section with a subtotal, and the shared category shows under both. The totals strip counts it once, and a note says to use the totals rather than adding the subtotals.
4. **Filters apply:** change the period, pick an account, or type in the search. The report follows. Pick type "Transfer": the report says nothing matches.
5. **Back to History:** use the switch: the paged list returns with the same filters.

- **Must not happen:** a transfer in the report; subtotals in different currencies added together; a report that ignores a filter shown above it.
- **Records:** none, or the two `zz-test-group` groups from step 3; delete them at the end.
