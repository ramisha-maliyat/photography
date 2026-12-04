# Aunim Photography — Nordic Editorial

A five-page static website. English + Danish, light + dark, responsive layouts, photo gallery, package prices, and inquiry preview. No framework, npm installation, API key, or database is needed.

## 1. Run locally

1. Extract the ZIP and open the `aunim-photography` folder in VS Code.
2. Install the Live Server extension if needed. Right-click `index.html` and choose Open with Live Server.
3. Alternatively, open a terminal in the project folder and run `python -m http.server 8000` (Windows: `py -m http.server 8000` also works), then open `http://localhost:8000`.
4. Use the same local server origin on all pages. Storage behavior for direct `file://` links differs by browser.

## 2. Add your photography

Read `images/README.md` for every file name. Export real JPEG files, not renamed PNGs. Drop them in the specified locations. Reload; placeholders disappear automatically once the photos load. No HTML changes needed. Home gallery reuses the portfolio images. Gallery click-to-zoom becomes available for successfully loaded photographs.

Use a strong vertical portrait for the hero, 12–14 tightly curated images for the gallery, two authentic behind-the-scenes images, and one real portrait of yourself. Avoid inconsistent editing or stock photos presented as client work. Obtain permission to publish client images. Do not export sensitive metadata (such as GPS coordinates). Use Squoosh or another image optimizer: target 1600–2200 px on the long edge for the hero and 1200–1800 px for gallery photos, roughly 150–500 KB per image, while preserving quality. JPEG quality around 75–85 is a starting point, not a rule.

For a different crop, add a CSS rule such as `.hero-photo img { object-position: 50% 30%; }` at the bottom of `css/style.css`. To add gallery entries, copy a complete `.story` article in `portfolio.html`, set its image path, and add translation keys to `js/translations.js` for the new caption and alt text. For a smaller public portfolio, delete unused `.story` articles from both portfolio and homepage (where relevant).

## 3. Customize content, language and themes

- `js/translations.js` contains the English (`en`) and Danish (`da`) strings. Edit both for each key. English HTML is the initial no-JavaScript content; update the equivalent HTML too if changing copy permanently. The script updates the HTML document language, titles, descriptions, photo alt text, placeholders, buttons and navigation.
- The EN/DA controls save the language in localStorage. First visit defaults to Danish for a Danish browser language, otherwise English.
- The moon/sun control saves the theme in localStorage. First visit follows the OS preference. The early `preferences.js` script applies it before styling.
- `css/style.css` defines colors at the top (`:root` and `:root[data-theme=dark]`), typography, photo proportions and responsive breakpoints. Google Fonts are optional; system fallback fonts work offline.
- Native browser date controls and validation prompts follow the browser/OS locale, so these may not exactly follow the site's language toggle.

## 4. Contact and pricing

Edit `js/config.js` with the confirmed email and Instagram URL. The supplied details are inherited demo values and must be verified before publication. Set an unused value to an empty string to hide that link and disable its sending action. The booking page previews the form data locally, opens the visitor's email app, or opens the browser print dialog for saving a PDF. Nothing is sent automatically; no database or backend is included. To receive web submissions directly, integrate a secure server-side contact form or a verified hosted form service. Review privacy obligations before collecting inquiries.

The three sample package prices in `prices.html` are stored as USD values in `data-usd` attributes; change those and the displayed fallback prices as needed. The converter starts at DKK, stores selected currency, and uses the latest available rates from an external endpoint when reachable; otherwise clearly labeled approximate rates. Rates, prices and package inclusions are not verified business offers. Replace with approved prices and terms. For a Denmark-first business, consider fixed DKK prices rather than currency conversion if that is how you invoice.

## 5. Publish

Push the extracted project folder (with photos) to a GitHub repository. Import that repository into Vercel or Netlify, choose a static site / Other preset, leave build command blank and set the publish directory to the folder containing `index.html`. Set a custom domain using your host's instructions. Before launch, test on a real iPhone and Android, confirm the contact links, test all languages and themes, check photo permissions, verify all business claims, prices and translations, and add a real privacy notice and legal terms appropriate for your operation. The static HTML starts in English; bilingual SEO with independently indexed Danish URLs would require a separate `/da/` page structure and hreflang tags.

## 6. Files

- `index.html` — Home
- `portfolio.html` — curated stories and image viewer
- `prices.html` — illustrative packages and currency conversion
- `about.html` — photographer introduction
- `contact.html` — inquiry form and preview
- `css/style.css` — styles and responsive layouts
- `js/preferences.js` — initial preferences
- `js/translations.js` — complete translation dictionary
- `js/config.js` — contact details and fallback rates
- `js/main.js` — controls, image loading, gallery, currency and inquiry
- `images/README.md` — image placement guide

## Testing notes

The pages were checked in Chromium at 320, 390, 768, 1024, 1440 and 1920 CSS pixels using an inline local test harness (no horizontal overflow in the 30 page/viewport checks in Danish). English/Danish switching, dark theme switching, mobile menu, lightbox with temporary test images, offline currency conversion and inquiry preview were exercised without JS errors. Normal HTTP/file navigation was blocked by the test environment, so cross-page localStorage persistence, package query navigation, external rates, fonts, actual mail delivery and browser print output still need end-to-end verification on your own local server. No photos are shipped. Previews use fallback fonts and intentional photo placeholders.

## V4 refinement

See `V4-REFINEMENT.md` for the new right-side navigation and testing notes.
