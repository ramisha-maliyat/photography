# Aunim Photography — V4

## What changed
- Mobile navigation is now an animated, right-aligned drawer with an obscured backdrop, internal close button, active-page highlight, a short editorial tagline and Instagram link.
- Close with the X, outside tap or Escape. Keyboard focus stays in the open drawer and returns to the trigger on close. Reduced-motion preferences are respected.
- Removed geographic captions, geographic filters and the country list from the header/menu/footer. Original photo paths and all story titles remain intact. The portfolio is now a single curated collection.
- Updated both English and Danish copy, including the about paragraph, and refined warm neutral colors, spacing, typography and photography treatments. Both light and dark modes remain supported.
- Shared visual overrides live in `css/refinement.css`, loaded after the two previous stylesheets. All five pages use the same navigation structure.

## Run locally
Extract the ZIP, enter the `aunim-photography` directory, then run `python -m http.server 8000` and open `http://localhost:8000`.

## Verification and limitations
Chromium inline-page tests exercised the drawer on all five pages, Escape, focus cycling and restoration, backdrop click, Danish switching, dark mode, desktop navigation visibility and homepage overflow checks at 320, 375, 390, 570, 820, 821 and 1440 CSS pixels. JavaScript syntax and translation references were checked. Direct URL navigation was blocked by the test environment, so verify actual cross-page navigation and persisted preferences on your local server. External Google Fonts were not loaded in the test, and no original photography files were supplied. Images are intentionally still placeholders; use your own photographs at the existing paths. Contact details and pricing are inherited and should be confirmed before publication.
