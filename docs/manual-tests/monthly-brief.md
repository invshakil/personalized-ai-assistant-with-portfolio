# Monthly brief (#26)

Signed in with the local admin login, on `yarn dev`. Reads only; nothing is saved.

1. **Find it:** the sidebar has "Monthly brief" under Overview. `/admin/reports` and the Overview's "Monthly brief" button open it too.
2. **Default month:** it opens on last month, with the month picker and Download PDF beside the title. The line under the title says "compared with" the month before and the same month last year, and the URL has no `?month=` until you pick one.
3. **Sentences and figures:** a few plain sentences, then one strip of three figures: Business net, Property net and Personal savings. Each figure's hint compares with last month and last year, in words ("৳… more than October").
4. **Same numbers as the other reports:** pick a month. Its Business income and net match `/admin/reports/financial` for that month. Its Property "Rent collected" (cash only; advances are a separate line) and net match `/admin/reports/property` for that month. Its savings match Money Manager. "Unpaid on bills up to <month>" matches the sum of the Outstanding Dues rows on `/admin/property/dashboard` with the same month picked (that card lists at most ten tenants and shows no total); a tenant who paid later still shows for an earlier month. On a phone-width window the label wraps rather than cutting off the tenant count.
5. **Other months and the PDF:** pick this month (marked "so far") and a month a year back; both load. A month older than the list, typed into the URL as `?month=2023-05`, loads and shows in the picker. Use Download PDF: it opens a PDF of the same month, with BDT amounts.

- **Must not happen:** a comparison with a month that has no records reading as growth (it should say "no records for …"); a combined total across business, property and personal money; a figure that differs from its own report for the same month; a page error for a month with no data; any change to the Solar report.
- **Records:** none; this test only reads.
