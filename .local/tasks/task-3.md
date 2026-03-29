---
title: Add Danger Zone Reset Data in Admin Settings
---
# Add Danger Zone Reset Data in Admin Dashboard

  ## What & Why
  Add a "Danger Zone" section at the bottom of the admin dashboard settings with a red warning design. This lets the admin reset/delete all test data (users, orders, transactions, etc.) with one button. Requires password "2486" for safety, and shows a confirmation popup before deleting.

  ## Done looks like
  - Red "Danger Zone" section at the bottom of admin settings modal with warning icon
  - "Reset All Data" button with danger styling
  - Tapping the button shows a popup asking for password (2486)
  - After correct password, shows a second confirmation popup listing what will be deleted
  - On confirm, deletes all documents from: users, orders, walletTransactions, earnings, myNetwork, notifications, chats, withdrawals, walletOrders, bookings, contacts, pushTokens, subRequests, businessOwners, expenses
  - Does NOT delete: settings, ottApps collections
  - Shows success/error feedback after deletion
  - Loading indicator while deletion is in progress

  ## Implementation details

  ### 1. lib/firestore.ts
  - Add a `resetAllData()` function that batch-deletes all documents from the listed collections
  - Use existing `clearAll` pattern (fetch all docs → writeBatch delete) for each collection
  - Skip `settings` and `ottApps` collections

  ### 2. app/admin-dashboard.tsx
  - Add state: `resetModalVisible`, `resetPassword`, `resetConfirmed`, `resetting`
  - Add "Danger Zone" section after the Social Media Links section in the settings modal
  - Red bordered card with warning icon and "Reset All Data" button
  - First popup: password input modal requiring "2486"
  - Second popup: Alert.alert confirmation listing what will be deleted
  - On confirm: call the resetAllData function, show loading, then success alert
  - After reset, call loadData() to refresh the dashboard

  ### Relevant files
  - `lib/firestore.ts` — add resetAllData function
  - `app/admin-dashboard.tsx` — add danger zone UI + password modal