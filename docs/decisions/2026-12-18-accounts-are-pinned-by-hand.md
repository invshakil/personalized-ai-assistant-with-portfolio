# Accounts are pinned by hand (#29)

**An account can be pinned from the Accounts page, and pinned accounts are listed first everywhere accounts are listed** (Shakil, 18 Dec 2026).

- **Where it applies:** every Account type → Account picker (the rule lives in `selectableAccounts` in `src/lib/accountPicker.ts`), the Accounts page, the Ledger's account filter, and anything else that takes the account list's order from `listAccountsWithBalances`. That list is ordered active first, then pinned, then by name.
- **Pinning only orders.** It never pre-selects an account: the type default ("default for its type") still decides what a form starts with. Forms with no saved default that start on "the first Cash account" or "the first Bank account", and the Convert drawer's first account, pick the first by name and ignore pins (`firstSelectableByName`). A pinned account that is inactive or under an archived type is still left out of the pickers.
- **Instead of:** sorting by how often each account is used. That needs a count on every load and reorders the lists under you, which breaks the habit of finding an account in the same place.
