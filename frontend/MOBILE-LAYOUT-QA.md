# Captain mobile layout release checklist

The iOS safe frame contains the route, fixed actions, sheets, banners and
camera overlays. Android still uses its native WebView window insets.

## Screen inventory
- First launch and all welcome slides: Skip, Continue, Back, Get Started.
- Sign-in: email, OTP, resend, change email, and returning from logout.
- Create Account: personal details, home map, vehicle documents, identity,
  review, profile photo, and verification code.
- Approval pending and rejection.
- Dashboard, calendar, ride offers and assignment sheets.
- Students, trip history, trip details, active trip and completion.
- Notifications, profile and edits, privacy, support, and logout confirmation.

## Native release gate
Use a new iPhone 14 Pro build and a compact Android device with fictional
accounts. Scroll in both directions and test taps with the keyboard shown,
during hide/show transitions, and with enlarged text. Check native camera and
permissions, map search, assigned routes, active GPS and trip completion with
controlled data. Browser fixture coverage does not certify those integrations.
