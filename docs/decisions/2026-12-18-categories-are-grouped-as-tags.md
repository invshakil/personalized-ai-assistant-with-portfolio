# Categories are grouped as tags (#30)

**A category group is a named set of categories, and a category can be in any number of groups** (Shakil, 18 Dec 2026).

- **Why:** picking dozens of categories one by one for a report is slow. A group makes it one pick, and tags let one category sit in two groups, such as a project and a trade.
- **The Ledger filters by group.** Picking groups means every category in them; categories picked as well are added (a union). Other filters, such as account and direction, still narrow the result. The export follows the same filter, and the AI's `list_money_entries` tool takes `groupNames`.
- **A group can mix income and expense categories.** Totals keep them apart by each entry's direction, so a refund in the group lowers the net, not the expense.
- **Merging a category moves its groups with its entries:** the kept category joins every group the merged one was in, so group reports don't lose the moved entries. Deleting a group never touches its categories or entries; deleting a category takes it out of its groups.
- **Instead of:** one parent per category, which can't put a category in two groups; and saved filter presets, which only the Ledger could use.
