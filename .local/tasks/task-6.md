---
title: Redesign 'How It Works' section in My Network — simpler, cleaner layout
---
# Redesign "How It Works" Section in My Network

  ## What & Why
  The current "How It Works" section in the My Network/Earning tab is cluttered and hard to follow. It has a 3-step vertical timeline, then a separate example box with L1/L2/L3 chain arrows. The whole thing needs a simpler, cleaner design that's easy to scan at a glance.

  ## Current state (lines ~803-868 in app/invite-earn.tsx)
  - A card with header "How It Works" + bulb icon
  - 3 numbered steps with dot connectors:
    - Step 1: "Join & Earn ₹20" (BUG: should be ₹10)
    - Step 2: "Refer & Earn ₹10"  
    - Step 3: "Earn on Purchases" (commission up to 3 levels)
  - An example box showing ₹1000 purchase flowing through L1→L2→L3 with arrows
  - Uses many nested Views, connector lines, chain items — very cluttered

  ## Done looks like
  - Replace the entire hiwCard block (lines ~803-868) with a simpler design
  - Fix the joining bonus amount from ₹20 to ₹10
  - A clean, scannable card with 3 simple rows — no vertical timeline dots/connectors
  - Each row: colored icon on left, short title + one-line description on right
    - Row 1: person-add icon, "Invite Friends" — "Share your Sponsor ID & earn ₹10 per signup"
    - Row 2: gift icon, "Joining Bonus" — "New members get ₹10 bonus instantly"  
    - Row 3: trending-up icon, "Earn Commission" — "Get 5% / 2.5% / 1% on orders from 3 levels"
  - Remove the complicated L1→L2→L3 example chain box entirely — the commission rates card above already shows this info
  - Clean dividers between rows (thin hairline)
  - Keep the existing blue color scheme, dark/light theme support
  - Remove unused hiw* styles from StyleSheet

  ## Implementation

  ### app/invite-earn.tsx
  1. Replace the hiwCard View block (~lines 803-868) with the new simpler card
  2. Fix joining bonus from ₹20 to ₹10 in the new text
  3. Remove unused styles: hiwCard, hiwHeader, hiwTitle, hiwStep, hiwStepDot, hiwStepNum, hiwStepContent, hiwStepTitle, hiwStepDesc, hiwConnector, hiwChainBox, hiwChainTitle, hiwChainRow, hiwChainItem, hiwChainIcon, hiwChainEmoji, hiwChainLabel, hiwChainValue

  ### Relevant files
  - app/invite-earn.tsx — only file that needs changes