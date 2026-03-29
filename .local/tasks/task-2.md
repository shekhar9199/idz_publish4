---
title: Change welcome bonus to ₹10
---
# Change Welcome Bonus to ₹10

## What & Why
Update the welcome/joining bonus from ₹20 to ₹10 in both the UI and the backend logic.

## Done looks like
- The sign-up screen banner reads "Get ₹10 Signup Bonus"
- New users who sign up receive ₹10 credited to their wallet (instead of ₹20)

## Out of scope
- Changes to the referral signup bonus (currently ₹10 for sponsor — stays the same)
- Any withdrawal or wallet display logic

## Tasks
1. Update the bonus amount in the backend `awardJoiningBonus` function from 20 to 10.
2. Update the UI banner text on the sign-up screen from "Get ₹20 Signup Bonus" to "Get ₹10 Signup Bonus".

## Relevant files
- `lib/firestore.ts:1450-1470`
- `app/auth.tsx:201`