# Property services: revenue by period, tenant counts, past external members (#23)

Signed in with the local admin login, on `yarn dev`. Saves a `zz-test-` external member; delete it at the end.

1. **Counts:** on `/admin/property/services`, compare each service's "Tenants now" with the Services column on `/admin/property` (Tenants tab, Active). They match: no past tenant is counted.
2. **Revenue by period:** back on Services, the Period is "This year". The card shows "Billed in <year>" per service and a total, and "Billed by month" lists each month, newest first. Choose "Last 12 months": "Billed by month" lists 12 months, ending this one. Then set a custom From and To: the figures and the URL change, and a reload keeps the choice.
3. **Assign list:** choose **Assign to Tenant**. The tenant list has current and scheduled tenants and external members, and no past tenants.
4. **External member leaves:** on `/admin/property`, External Members tab, add `zz-test-parker` with a ৳500 Bike Parking service, then open `/admin/property/payments` for this month, which generates the bills. `zz-test-parker` has one. Back on External Members, deactivate them. Their services show as ended, and on Payments this month their unpaid bill is gone.
5. **Re-activate:** on External Members → Past Members, re-activate `zz-test-parker`. Services shows them on Bike Parking again. Deactivate them once more.
6. **Delete:** on External Members → Past Members, the delete (bin) button on `zz-test-parker` asks to confirm, then removes them for good.

- **Must not happen:** a past tenant counted on the Services page; a past external member's unpaid bill staying after they leave; a delete going through for a member with money recorded on a bill or an unsettled advance (the dialog says why and keeps them); the delete button on an active member or a resident.
- **Records:** `zz-test-parker`, deleted in step 6. If you stopped before step 6, deactivate and delete it the same way.
