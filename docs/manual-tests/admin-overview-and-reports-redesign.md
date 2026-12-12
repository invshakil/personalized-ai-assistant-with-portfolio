# Overview and reports redesign (#24)

Signed in with the local admin login, on `yarn dev`. Reads only; nothing is saved.

1. **Overview:** open `/admin`. A greeting and the month show at the top, with AI Assistant, Money Manager and Reports buttons. Next comes "Needs attention", or one line saying nothing needs attention. Then eight tiles, then the Business, Property, Personal money and AI usage cards, two per row on a laptop.
2. **Links:** click each tile and the Business, Property and Personal money cards' links (Report, Open). Each opens the same page the old Overview linked to. The new links (each attention item, and Settings on the AI usage card) open Payments, Money, Accounts, the Financial Tracker report or AI Settings.
3. **Rent wording:** if a tenant hasn't paid this month but isn't late, the rent tile says "N tenants still to pay" in orange, not "overdue". It turns red only once a bill is overdue.
4. **Light mode:** switch to light mode in the header. Tiles, cards and the AI chart stay readable: green and orange figures are dark enough to read, and nothing shows as a dark box.
5. **Reports:** open `/admin/reports/financial`. Four tiles (Income, Costs, Net profit, Month on month), a few sentences about the range, then the charts and tables. Change the date range and use Download PDF. Then open `/admin/reports/property`, pick a month and a year (three years back to next year) and see the tiles update.

- **Must not happen:** a figure that differs from before the change, an old link that goes somewhere new, unpaid rent called overdue before it is, a negative savings rate shown as 0%, or any change to the Solar report.
- **Records:** none; this test only reads.
