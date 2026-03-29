# Move Earning History into Total Earnings Card & Explain Commission Separately

  ## What & Why
  Two changes to the Earning tab in My Network:

  1. **Earning History inside Total Earnings card**: Currently "Earnings History" is a standalone section title with a transaction list below the Digi Points card. Move it into the Total Earnings summary card as a small tappable icon/button (like a clock/history icon) that expands to show the earning history list inline within the card or scrolls to the list.

  2. **Explain Earn Commission separately**: The "Earn Commission" row in "How It Works" just says one line. Replace it with a more detailed standalone card that clearly explains the 3-level commission system:
     - When someone in your network purchases a service and the order is completed, you earn a commission
     - L1 (Direct referral): You get 5% of the order amount
     - L2 (Their referrals): You get 2.5%
     - L3 (Their referrals' referrals): You get 1%
     - Brief example: "If your referral buys a ₹1000 service, you earn ₹50"

  ## Done looks like
  1. Total Earnings card has a small history icon (time-outline) in the top-right corner. Tapping it scrolls down to or expands the Earnings History list. Remove the standalone "Earnings History" section title.
  2. "How It Works" card only has 2 rows (Invite Friends, Joining Bonus). The "Earn Commission" item is removed from it.
  3. A new "How You Earn Commission" card appears between the Earning Model (L1/L2/L3 rate badges) and the How It Works card, with a clear step-by-step explanation of the commission flow.

  ## Implementation

  ### app/invite-earn.tsx

  #### 1. Total Earnings card — add history icon
  - Add a Pressable with time-outline icon in the earnSummaryHeader (top-right of Total Earnings card)
  - On press, scroll to the earnings history section (using a ref or just keep the section below)
  - Change the standalone "Earnings History" text to be inside the Total Earnings card header area

  #### 2. Remove "Earn Commission" from How It Works
  - Remove the third item from the hiwCard array (the trending-up commission row)
  - Only keep "Invite Friends" and "Joining Bonus" rows

  #### 3. Add "How You Earn Commission" explanation card
  - New card between the Earning Model badges row and the How It Works card
  - Card content:
    - Header: briefcase icon + "How You Earn Commission"
    - Simple text explanation: "When someone in your network buys a service and the order is completed, you earn a percentage based on your level connection:"
    - 3 clean rows:
      - "Direct Referral (L1)" — "5% of order value"
      - "2nd Level (L2)" — "2.5% of order value"  
      - "3rd Level (L3)" — "1% of order value"
    - Example line at bottom: "Example: Your referral buys ₹1000 service → You earn ₹50"
  - Use the existing blue color scheme, dark/light theme support

  ### Relevant files
  - app/invite-earn.tsx — only file that needs changes
  