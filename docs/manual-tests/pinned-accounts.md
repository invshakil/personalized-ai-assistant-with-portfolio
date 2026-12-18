# Pinned accounts (#29)

Signed in with the local admin login, on `yarn dev`. Pins and unpins an account; put it back as it was afterwards.

1. **Pin one:** on `/admin/money/accounts`, use the pin button in an account's Actions (pick one low in the list). The list reloads with that account at the top of the active accounts, a small pin beside its name, and the button now reads "Unpin".
2. **Pickers:** open "Add entry" on `/admin/money/entries`. In the Account list, the pinned account is first. Pick its type in "Account type": it is still first in that type's list, and the account that gets pre-selected is still the type's default, not the pinned one.
3. **Other forms:** the Transfer drawer on the Accounts page and the expense form on `/admin/finance/expenses` list the pinned account first too.
4. **Ledger filter:** on `/admin/money/entries`, the Account filter lists the pinned account first.
5. **Unpin:** back on `/admin/money/accounts`, unpin it. It returns to its place in name order.

- **Must not happen:** a pinned account becoming the pre-selected account in a form, including a form with no saved default (it starts on the first account by name); an inactive pinned account appearing in a picker; any balance changing.
- **Records:** changes only the pin on an existing account. Unpin it at the end.
