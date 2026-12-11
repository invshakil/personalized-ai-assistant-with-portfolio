# Overview and reports redesign (#24)

Signed in with the local admin login, on `yarn dev`. Reads only; nothing is saved.

1. **Overview:** open `/admin`. A greeting and the month show at the top, with Ask AI, Money Manager and Reports buttons. A "Needs attention" list comes next, or one line saying nothing needs attention. Then eight tiles, then the Business, Property and Personal money cards, then AI usage.
2. **Links:** click each tile and each card's link (Report, Open, Settings). Each opens the same page the old Overview linked to.
3. **Light mode:** switch to light mode in the header. Tiles, cards and the AI chart stay readable, with no dark boxes or white-on-white text.
4. **Business report:** open `/admin/reports/financial`. Four tiles (Income, Costs, Net profit, Month on month), a few sentences about the range, then the charts and tables as before. Change the date range and download the PDF.
5. **Property report:** open `/admin/reports/property`. Pick a month and a year from the type-to-filter pickers; the years run from three years ago to next year. The tiles and cards update.

- **Must not happen:** a number that differs from before the change, a link that goes somewhere new, a hardcoded colour that ignores the theme, or any change to the Solar report.
