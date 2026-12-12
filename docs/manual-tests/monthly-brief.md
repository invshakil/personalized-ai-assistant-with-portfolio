# Monthly brief (#25)

Signed in with the local admin login, on `yarn dev`. Reads only; nothing is saved.

1. **Find it:** the sidebar has "Monthly brief" under Overview. `/admin/reports` and the Overview's "Monthly brief" button open it too.
2. **Default month:** it opens on last month. The header says "compared with" the month before and the same month last year, and the URL has no `?month=` until you pick one.
3. **Sentences and tiles:** a few plain sentences, then three tiles: Business net, Property net and Personal savings. Each tile's hint compares with last month and last year, in words ("৳… more than October").
4. **Same numbers as the other reports:** pick a month. Its Business income and net match `/admin/reports/financial` for that month. Its Property collected and net match `/admin/reports/property` for that month. Its savings match Money Manager.
5. **Other months and the PDF:** pick this month (marked "so far") and a month two years back; both load. Use Download PDF: it opens a PDF of the same month, with BDT amounts.

- **Must not happen:** a combined total across business, property and personal money; a figure that differs from its own report for the same month; a page error for a month with no data; any change to the Solar report.
- **Records:** none; this test only reads.
