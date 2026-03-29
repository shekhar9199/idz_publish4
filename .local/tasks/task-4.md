---
title: Add Category Earnings breakdown to Business Book
---
# Add Category Earnings to Business Book

  ## What & Why
  The business book currently shows total revenue as a single number. The admin wants to see revenue broken down by the two service categories: **Meta Ads** and **Premium/OTT**. This gives better visibility into which service is earning more.

  ## Done looks like
  - A new "Category Earnings" card in the business book overview tab (between the hero card and the earning graph, or after the quick stats row)
  - Shows two categories side by side:
    - **Meta Ads** — total revenue from completed orders where service_name contains "Meta Ads"
    - **Premium/OTT** — total revenue from completed orders where service_name contains "Premium"
  - Each category shows: icon, label, amount (₹), and percentage of total revenue
  - A simple horizontal bar or visual indicator showing the proportion
  - Respects the date filter (Today/Week/Month/All Time) already in use
  - Matches the existing card styling and dark/light theme support

  ## Implementation details

  ### app/business-book.tsx
  - Add a `categoryEarnings` useMemo that splits `filteredOrders` (completed) into meta_ads and premium based on `service_name`
    - Meta Ads: `o.service_name?.toLowerCase().includes("meta ads")`
    - Premium: `o.service_name?.toLowerCase().includes("premium")`
  - Calculate revenue sum for each category and percentage of total
  - Add a "Category Earnings" card in the overview section after the quick stats row (before the Breakdown card)
  - Card design: two side-by-side mini cards or a stacked list, each with:
    - Category icon (megaphone for Meta Ads, diamond for Premium)
    - Category name
    - Revenue amount (formatted)
    - Percentage bar showing share of total revenue
    - Use existing color scheme: purple/violet (#8B5CF6) for Meta Ads, orange (#F97316) for Premium

  ### Relevant files
  - `app/business-book.tsx` — the only file that needs changes