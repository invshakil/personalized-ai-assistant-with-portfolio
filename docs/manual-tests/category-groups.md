# Category groups (#30)

Signed in with the local admin login, on `yarn dev`. Saves a `zz-test-` group; delete it at the end.

1. **Add a group:** on `/admin/money/categories`, the Groups card sits above the list. Use "Add group", name it `zz-test-group`, pick two or three expense categories that have entries, and save. The card lists it with its category count and chips.
2. **Ledger by group:** click the group's name. The Ledger opens on "All time" with the Group filter set, and shows only entries in those categories. The Entries count and Expense match the sum of those categories (open each category's link from the Categories page to compare).
3. **Group plus a category:** add one more category in the Category filter. Its entries are added to the list, not intersected with it. Then pick an account: the list narrows to that account.
4. **Edit:** back on the Categories page, edit the group, take one category out and rename it to `zz-test-group-2`. The card updates, and the Ledger link shows the smaller set.
5. **Delete:** delete the group. The categories and their entries are unchanged, and the Ledger's Group filter disappears when no groups are left.

- **Must not happen:** a group's entries changing when the group is edited or deleted; a duplicate group name being saved; transfers showing under a group.
- **Records:** the `zz-test-group` group only. Delete it at the end.
