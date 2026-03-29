# Bank Account Withdrawal & Admin Payout

## What & Why
Replace the current UPI-based withdrawal system with bank account transfers, and add an admin push-payout feature. Currently, users withdraw via UPI ID, and their saved bank details (account name, number, IFSC, PAN) are stored but not used for payouts. This change makes the bank details the primary payout method and gives the admin the ability to push payments directly to users. Also add an earnings breakdown visible to admin so they can see how much a user earned (commissions, referral bonuses, welcome bonuses) vs how much they deposited.

## Done looks like
- **User withdrawal screen** no longer asks for a UPI ID — it uses the user's verified bank account details instead
- Users can only request a withdrawal if their bank details are verified by admin
- A clear message is shown if bank details are not yet verified, with a link to add/update them
- The withdrawal request stores the user's bank details (account name, account number, IFSC, bank name) instead of UPI ID
- Withdrawal history shows bank account info instead of UPI ID
- **Admin dashboard — user detail modal** shows an earnings summary: total earned (commissions + referral bonuses + welcome bonuses) vs total deposited, alongside the existing wallet balance
- **Admin dashboard** has a new "Send Payout" feature where admin can select any user and push money directly to their bank account (deducting from wallet and creating a transaction record)
- Admin can view the user's verified bank details when processing withdrawal requests
- The WithdrawalRequest data model is updated to store bank details instead of UPI ID

## Out of scope
- Automated bank transfers via API (payouts remain manual — admin sees bank details and transfers externally)
- Removing the UPI payment system for adding money (only withdrawal UPI is removed)
- Changes to the UPI-based wallet recharge flow (that stays as-is)

## Tasks
1. **Update WithdrawalRequest data model** — Replace the `upiId` field with bank account fields (`bankAccountName`, `bankAccountNumber`, `bankIfsc`, `bankName`) in the interface and Firestore operations.

2. **Update user withdrawal screen** — Remove UPI ID input, replace with display of verified bank details, add a guard that requires verified bank details before allowing withdrawal, and link to bank details screen if not set up.

3. **Update withdrawal history display** — Show bank account info (masked account number, bank name) instead of UPI ID in both user-side and admin-side withdrawal history.

4. **Add earnings breakdown in admin user detail** — When admin opens a user's details, show a summary of total earnings (calculated from transactions of type `level_commission`, `referral_bonus`, `welcome_bonus`) alongside the wallet balance and deposit total.

5. **Add admin push-payout feature** — Add a section in the admin dashboard where admin can search/select a user, see their verified bank details and earnings balance, enter an amount, and create a payout record that deducts from the user's wallet with a transaction log entry.

6. **Update admin withdrawal review** — When admin views pending withdrawal requests, show the user's full bank details (account name, number, IFSC, bank name) so they can process the transfer manually.

## Relevant files
- `lib/firestore.ts:213-226`
- `lib/firestore.ts:1512-1565`
- `lib/firestore.ts:1735-1820`
- `app/withdraw.tsx`
- `app/bank-details.tsx`
- `app/admin-dashboard.tsx:149,388-417`
- `app/(tabs)/profile.tsx`
