# Redesign DE ID to month-year-sequence format

## What & Why
Replace the current DE ID system (DE + incrementing number like DE01, DE02) with a new format encoding month, year, and a 4-digit sequence number. The ID is now purely numeric with no prefix. This makes IDs more meaningful and time-aware.

Format: `MYYXXXX` (7 digits for months 1-9) or `MMYYXXXX` (8 digits for months 10-12)
- M/MM = month (no leading zero)
- YY = 2-digit year
- XXXX = 4-digit sequence (0001–9999)

Example progression: 3260001 → 3260002 → ... → 3269999 → 4260001 (rolls to next month). Year rollover: 12269999 → 1270001.

Existing users must be migrated to the new format. All "DE" prefixes removed from stored IDs.

## Done looks like
- New users get IDs in the MYYXXXX format (e.g. 3260001)
- No "DE" prefix stored in the database — IDs are just numbers
- When a month's sequence reaches 9999, the next ID rolls to the following month
- All existing users' uniqueId and referredBy fields are migrated from old format (DE01, DE02...) to the new format, preserving referral chains
- The "DE ID" label in the UI can stay as a display label, but the stored value has no prefix
- Counter document in Firestore tracks current month/year and last sequence number
- DZ/DE compatibility lookup layer in getByUniqueId and getByReferredBy can be removed or simplified

## Out of scope
- Changing the "DE ID" label text in the UI (keep it as a display label)
- Changing any business logic around referrals or network — only the ID format changes

## Tasks
1. **Redesign generateUniqueId** — Update the counter document structure to track `{month, year, lastSeq}`. Generate IDs as `MYYXXXX` format. When lastSeq reaches 9999, increment month (and year if needed). Use a Firestore transaction for atomicity.

2. **Build migration function** — Create a one-time migration that reads all users, assigns new-format IDs in chronological order (by createdAt), and updates both `uniqueId` and `referredBy` fields plus any `myNetwork` documents referencing old IDs. Update the counter document to reflect the last assigned ID.

3. **Clean up DZ/DE compatibility layer** — Remove or simplify the fallback lookups in `getByUniqueId` and `getByReferredBy` that try both DE and DZ prefixes. Remove the DZ→DE auto-migration in auth-context.

4. **Update UI references** — Remove "DE" prefix stripping/adding logic if any exists. Ensure the stored numeric ID displays correctly everywhere (profile, network, admin dashboard, share text).

## Relevant files
- `lib/firestore.ts:1096-1162`
- `lib/auth-context.tsx:66-78,185-198,258-266`
- `app/invite-earn.tsx:199-227,342-356`
- `app/admin-dashboard.tsx:124,149,415,1616-1655`
- `app/(tabs)/profile.tsx:367-375`
