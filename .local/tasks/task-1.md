---
title: Add OTP Email Verification to Signup
---
# OTP Email Verification for Signup

## What & Why
Add OTP (one-time password) email verification to the signup flow so users must verify they own the email address before their account is created. This prevents fake email signups (e.g., using `@hm.com`). Uses Resend as the email delivery service with the API key hardcoded (not as a secret) since the app will be built as an AAB file.

The OTP flow applies to both:
1. The main signup screen (`auth.tsx`)
2. The "Register Member" modal in the My Network screen (`invite-earn.tsx`)

## Done looks like
- When a user signs up, after filling the form and tapping "Sign Up", they see a 6-digit OTP input screen instead of immediately creating the account.
- An email from iDigitalZone arrives with a 6-digit code (valid for 10 minutes).
- The user enters the code; if correct, the account is created as before.
- If the code is wrong, an error message is shown.
- A "Resend OTP" button is available with a 60-second cooldown timer.
- The same OTP flow works when registering a member from the My Network screen.
- Hindi translations are included for all new UI strings.
- The Resend API key is stored in the codebase directly (not as an env secret).

## Out of scope
- MX record domain validation (separate enhancement)
- SMS/phone OTP verification
- Email verification for existing accounts (only new signups)
- Custom email domain setup in Resend (will use default sender)

## Tasks
1. Install the `resend` npm package on the backend.
2. Create a backend API endpoint `POST /api/otp/send` that generates a 6-digit OTP, stores it in memory (with expiry timestamp and email), and sends it via Resend. Use the API key `re_EtdDB72x_As6YHXGwQuY5zhSBbPULXUrR` directly in code.
3. Create a backend API endpoint `POST /api/otp/verify` that validates the OTP against the stored value, checking expiry (10 min) and max attempts (5).
4. Create an OTP verification modal/screen component with a 6-digit input, countdown timer, and resend button. Include Hindi translations for all new strings.
5. Integrate the OTP flow into the main signup screen (`auth.tsx`): after form validation passes, send OTP first, show verification UI, then create the account only after successful verification.
6. Integrate the OTP flow into the Register Member modal in `invite-earn.tsx`: same send → verify → create flow.
7. Style the OTP screen to match the app's existing dark theme and design language.

## Relevant files
- `app/auth.tsx`
- `app/invite-earn.tsx:384-469`
- `server/index.ts`
- `server/routes.ts`
- `lib/language-context.tsx`
- `lib/auth-context.tsx:210-270`