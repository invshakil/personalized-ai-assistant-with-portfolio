# A Monthly brief, with business, property and personal money kept apart (#26)

**A new report, the Monthly brief, shows one month across the business, the flats and personal money, each against the month before and the same month a year earlier. The three are shown side by side and never added up** (Shakil picked it from the report options in #24; Claude chose the design, 12 Dec 2026).

- **Why:** the existing reports each cover one area over a range. None answered "how did this month go?", or compared a month with the last one or the same month a year ago.
- **Why never added up:** money taken home from the business or the flats is also recorded as income in Money Manager. A combined "everything in, everything out" figure would count it twice.
- **Same numbers as the other reports:** the brief reads the services those reports use: business profit and loss, the property month stats and the personal savings calculation. So a figure in the brief matches its own report for the same month.
- **Month-end balances:** `listAccountsWithBalances` takes an optional `asOf` date and counts only entries up to it. Opening balances always count, because they are often back-dated. An account created after the month with no entries by then is left out. Foreign-currency accounts use today's rate, as Money Manager does.
- **Opens on the last full month**, because a brief is about a month that's over. The current month is in the picker, marked "so far". The month is in the URL.
- **Where it sits:** in the sidebar under Overview, and as the Overview's report button. `/admin/reports` now opens the brief instead of the Financial Tracker report.
- **Looks like the restyled pages:** it uses the graphite style from #25: the month picker and PDF beside the title, and the three results in one figure strip. The cards below link on to each area's report.
- **Instead of:** an AI-written summary. The sentences are worked out by tested code, so they never invent a figure.
