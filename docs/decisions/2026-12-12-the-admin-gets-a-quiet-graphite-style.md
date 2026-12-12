# The admin gets a quiet graphite style, starting with the four most-used pages (#25)

**The admin theme moved from the navy and neon template look to a quiet graphite style, and the Ledger, Accounts, property Payments and Tenants pages were restyled with it. Features, links and flows are the same; one row's rarer actions moved into a menu** (Shakil asked for a different, less dated style on the pages he uses most; Claude chose the design, 12 Dec 2026).

- **Why graphite:** the old theme was a purchased-template palette (navy surfaces, neon green, cyan and orange), with solid coloured status chips in white text. Neutral surfaces with hairline borders leave colour for what it means: money in, money out, overdue.
- **What the theme changes everywhere:** surfaces and text in both modes; calmer status colours; status chips become soft tinted pills; table headers get a quiet band; inputs get a faint fill; buttons have no shadow; numbers use tabular figures so amounts line up. Appearance settings (primary colour, radius, density, borders, shadow) still apply.
- **Shared pieces:** `PageHeader` takes an `actions` slot, so each page's buttons sit beside its title. `StatStrip` shows a page's figures in one divided strip instead of separate cards. `StatusPill` gives Paid, Overdue, Active and the rest one look. `FilterBar` holds a page's filters.
- **Payments row actions:** eight icon buttons became Record, Edit and a "More" menu (apply advance, charges, vouchers, receipts, delete). Recording a payment is the frequent action; the rest are one extra click.
- **Scoped so other pages keep their look:** the theme's neutral outlined button and outlined chip apply only to plain (primary or default) ones; coloured outlined buttons and chips keep their colour. Avatars keep MUI's colours. Solid status colours get MUI's own readable text colour.
- **Small changes on purpose:** payment statuses read "Paid" rather than "PAID"; the Vouchers action is no longer green, since it sits in the menu.
- **Removed:** the unused Tailwind `StatCard` in `components/admin/`, which broke the no-Tailwind-in-admin rule.
- **Instead of:** redoing the reports first. Shakil said he rarely opens them; they follow in a later PR along with the Monthly brief.
