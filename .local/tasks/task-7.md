---
title: Move Earning History into Total Earnings card & explain commission separately
---
# Move Earning History into Total Earnings Card & Explain Commission Separately

  ## What & Why
  Two changes to the Earning tab in My Network:

  1. **Earning History icon in Total Earnings card**: Add a small history/clock icon inside the Total Earnings summary card (top-right area). The earning history transaction list stays in its current position below the card, but:
     - Remove the standalone "Earnings History" section title text
     - Cap the visible list to the 5 most recent entries
     - Add a "Show more" button at the bottom to expand and show all entries
     - The Total Earnings card already exists above the Earning Model section — keep it there

  2. **Explain Earn Commission separately**: Remove the "Earn Commission" row from the How It Works card (keep only "Invite Friends" and "Joining Bonus"). Add a new standalone card between the Earning Model (L1/L2/L3 rate badges) and the How It Works card that explains the commission system in detail:
     - When someone in your network buys a service and the order is completed, you earn commission
     - L1 (Direct): 5% of order value
     - L2 (2nd Level): 2.5% of order value
     - L3 (3rd Level): 1% of order value
     - Example: "Your referral buys ₹1000 service → You earn ₹50"

  ## Done looks like
  1. Total Earnings card has a small time-outline icon in the top-right
  2. No standalone "Earnings History" title text
  3. Earnings list shows only 5 most recent, with "Show more" to expand
  4. "How It Works" card has only 2 rows (Invite Friends, Joining Bonus)
  5. New "How You Earn Commission" explanation card between Earning Model badges and How It Works card

  ## Implementation

  ### app/invite-earn.tsx

  #### 1. Total Earnings card — add history icon
  - Add a small Pressable with time-outline icon in the earnSummaryHeader row (right side)
  - Remove the standalone \`<Text>Earnings History</Text>\` section title (line ~869)

  #### 2. Cap earnings list to 5 + Show more
  - Add a state variable \`showAllEarnings\` (default false)
  - Slice earningRecords to first 5 when showAllEarnings is false
  - Add a "Show more" / "Show less" Pressable below the list

  #### 3. Remove "Earn Commission" from How It Works
  - Remove the third item from the hiwCard map array (trending-up commission row)
  - Keep only "Invite Friends" and "Joining Bonus"

  #### 4. Add "How You Earn Commission" card
  - Insert between commStructureRow and hiwCard
  - Card with header: briefcase icon + "How You Earn Commission"
  - Text: "When someone in your network buys a service and the order is completed, you earn commission based on your level:"
  - 3 rows with level info (L1 5%, L2 2.5%, L3 1%)
  - Example at bottom in a highlighted box

  ### Relevant files
  - app/invite-earn.tsx — only file that needs changes