---
title: Reset user counter (DZ numbering) during Danger Zone reset
---
# Reset User Counter on Danger Zone Reset

  ## What & Why
  When the Danger Zone reset is used, all users are deleted but the `counters/userCounter` document is preserved. This means the next user created after reset continues from the old number (e.g. DZ26) instead of restarting from DZ01. The counter should also be reset so new accounts start fresh from DZ01.

  ## Done looks like
  - After Danger Zone reset, the `counters/userCounter` document is deleted
  - The first new user account created after reset gets uniqueId DZ01

  ## Implementation details

  ### lib/firestore.ts — resetAllData() function (~line 1929)
  - Add "counters" to the collectionsToDelete array
  - This will delete the counters/userCounter document along with everything else
  - When the next user signs up, the counter code already handles the missing document case, so it will start from 1 (DZ01)

  ### Relevant files
  - lib/firestore.ts — only file that needs changes (one word added to the array)