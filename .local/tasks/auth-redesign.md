# Redesign Sign In & Sign Up Screens

## What & Why
Completely redesign the auth screen (`app/auth.tsx`) to give it a more premium, modern look. The current screen uses a dark hero block + floating card layout with a cyan accent. The new design should feel polished, visually striking, and consistent with the app's teal/orange color theme from `constants/colors.ts`.

## Done looks like
- Sign In and Sign Up screens look visually impressive — full-screen layered background, bold typography, refined input fields
- The tab switcher between Sign In and Sign Up is smooth and modern (e.g. a sliding indicator or well-styled segmented control)
- Input fields feel premium: rounded with clear focus states, subtle shadows, and properly spaced icons
- The CTA button is eye-catching with a gradient or bold solid color
- Signup shows a "₹20 Signup Bonus" incentive in a stylish way
- Forgot password flow and error states are polished
- All existing logic (Firebase login/signup, validation, password reset modal) is preserved exactly — only the UI changes
- Works well on both light and dark themes

## Out of scope
- Adding new auth methods (Google, phone OTP, etc.)
- Any backend or auth logic changes
- Changes to any other screen

## Tasks
1. **Redesign the visual layout** — Replace the hero + floating card with a full-screen gradient or layered background design. Use bold, large typography for the heading. Position the logo prominently at the top.

2. **Restyle the tab switcher** — Replace the plain pill tabs with a sliding animated indicator or a more premium segmented control that smoothly transitions between Sign In and Sign Up.

3. **Restyle input fields and CTA** — Give inputs a refined look with soft shadows, clear active/focus borders, and consistent icon sizing. Make the submit button bold and prominent with a strong gradient or teal solid color. Style the "Forgot password?" link elegantly.

4. **Polish the signup bonus banner and footer** — Style the ₹20 bonus strip as a glowing or gradient badge. Clean up the footer ("Secure & Encrypted · Made in India").

5. **Restyle the password reset modal** — Make the modal match the new overall aesthetic with rounded corners, clean typography, and properly styled buttons.

## Relevant files
- `app/auth.tsx`
- `constants/colors.ts`
- `lib/auth-context.tsx`
- `lib/useTheme.ts`
