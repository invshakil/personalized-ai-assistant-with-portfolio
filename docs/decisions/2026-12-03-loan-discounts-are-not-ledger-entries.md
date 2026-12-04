# Loan discounts are their own table, not ledger entries (#21)

**A discount on a loan or due is an `ObligationDiscount` row that lowers what is left on the loan; it is never a `MoneyEntry`** (Shakil asked for the feature; Claude chose the design, 3 Dec 2026).

- **Why:** no money moves when a shop takes 500 less, so nothing should change in an account balance, a category or the savings number. A ledger entry would need a fake account or a fake income category to stay balanced.
- **Instead of:** lowering the loan's principal with "Edit amount". That closes the balance too, but loses when and why it happened, and it can't appear on the payment statement.
- **A discount given with a payment is tied to it** (`paymentEntryId`, cascade): both are saved in one transaction, and deleting the payment deletes the discount, the same way a payment's fee works.
- **Limits:** only a loan (not a recurring allowance) can be discounted, and never by more than is left after its payments. It works in both directions: for money I lent, a discount is a debt I forgive.
- **This PR is stacked on the tooling PR (#20)**, by Shakil's choice, though the rules say one PR at a time.
