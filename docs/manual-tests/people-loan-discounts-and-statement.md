# Loan discounts and the payment statement PDF (#21)

Signed in with the local admin login. Saves a `zz-test-` person, a due, payments and discounts, and they are cleaned up afterwards.

1. **Set up:** on `/admin/money/people`, add a person called `zz-test-shop`, open them, and add a loan "I owe them" of ৳1,000. Note the balance of the Cash account on `/admin/money/accounts`.
2. **Pay half:** in Record a payment, choose "I paid them", ৳500 from Cash, against that loan. The loan card should show ৳500 left.
3. **Discount the rest:** on the loan card, choose Apply discount, then "All of it", and Apply discount. The card should say "settled" and "৳500 discounted". The history should show a blue Discount row. Cash should be down by ৳500 only.
4. **Pay with a discount:** add a second loan of ৳1,000. Record a payment of ৳600 against it with a Discount of ৳400. That loan should say "settled". Try a ৳600 payment with a ৳500 discount on a fresh ৳1,000 loan: you should get an error and no new payment.
5. **Undo:** remove the first discount with the undo icon in the history. The first loan should go back to ৳500 left. Delete the ৳600 payment on `/admin/money/entries`: the second loan should go back to ৳1,000 left.
6. **PDF:** in the person's drawer, choose Download PDF. You should get a Payment Statement with every payment and discount by date, oldest first, then the total paid, the discounts and what you still owe.
7. **Signed out:** in a private window, open the PDF address from step 6. You should get an Unauthorized answer.

- **Must not happen:** a discount changing an account balance or the Money dashboard; a discount bigger than what is left; a payment saved when its discount was refused.
- **Records:** `zz-test-shop`, its loans and the payments against Cash. Delete the payments on `/admin/money/entries`, then the person on `/admin/money/people`.
