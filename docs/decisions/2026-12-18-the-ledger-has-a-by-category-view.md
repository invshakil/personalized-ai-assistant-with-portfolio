# The Ledger has a by-category view (#31)

**The Ledger switches between History (every entry) and By category (the same entries summed per category)** (Shakil, 18 Dec 2026).

- **Same filters, same page.** The switch is `?view=categories` on `/admin/money/entries`, so date range, groups, categories, accounts, currency and search all apply to both views and survive the switch. Clicking a category in the report opens its entries in History.
- **What a row shows:** one category in one currency and one kind, with its amount, entry count, first and last date, and its share of its section's total for that kind and currency. The kind comes from the entries' direction rather than the category, so a category whose kind was changed after it had entries still shows its money. Expense rows come first (BDT first, biggest first), then income. Clicking a row opens exactly its entries in History: that category, currency and type.
- **Groups make sections.** With groups picked, each group is a section with its own subtotal, and categories picked on their own sit under "Other categories". A category in two picked groups shows under both, so the overall totals come from the entries once, never from adding the subtotals; the view says so.
- **Currencies stay apart.** Each row and subtotal is in one currency. Nothing is converted to BDT, because the stored rates could make a mixed total look exact when it isn't.
- **Transfers are left out:** they have no category.
- **The AI gets the same report** through `get_money_category_breakdown`, with the same filters as `list_money_entries`.
- **Instead of:** a separate report page under Reports, which would need its own filters and lose the click-through to the entries.
