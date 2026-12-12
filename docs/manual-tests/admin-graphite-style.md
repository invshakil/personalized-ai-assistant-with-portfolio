# The graphite style on Ledger, Accounts, Payments and Tenants (#25)

Signed in with the local admin login, on `yarn dev`. Steps 1 to 4 only read. Step 5 saves, on `zz-test-` records only.

1. **Ledger** (`/admin/money/entries`): Export, Transfer and Add Entry sit beside the title. Filters are in one bar. Totals show in one strip: entries, then Income and Expense when there are any, and Net when there are both. Type shows as a soft pill; clicking it still filters by type.
2. **Accounts** (`/admin/money/accounts`): Transfer and Add Account beside the title. One strip with cash position, card debt and the number of accounts in use. Each row has a small icon for its kind of account. Clicking a row still opens its recent transactions.
3. **Payments** (`/admin/property/payments`): Re-Generate Month and Download all beside the title. Amounts are right-aligned. Status is a soft pill (Paid, Partial, Pending, Overdue). Each row shows Record (when something is owed), Edit and a "…" menu with the other actions.
4. **Tenants** (`/admin/property`): a figure strip with occupancy. Unit cards have no coloured side bar. The Active/Past switch is one segmented control. Dates read "05 Mar 2026" in every column.
5. **Still works:** on a `zz-test-` tenant's payment, use "…" → One-off charges, add a `zz-test-` charge, then remove it. Then toggle light and dark mode in the header, and check that everything on all four pages is readable.

- **Must not happen:** a missing button or action; a figure that differs from before; white text on a pale pill; dark boxes in light mode.
- **Records:** a `zz-test-` charge on a `zz-test-` tenant, removed in step 5.
