# Aunim Photography — V7.5 Quiet Editorial / Signature Wordmark

A static five-page photography site, redesigned from V6.1. No framework, package install, external font, tracking script, remote stock photography, or external contact link is required. The full-bleed hero uses a neutral gradient until a photo is added; gallery placeholders are explicitly labeled.

## Open locally — recommended

Use the included preview server (Python standard library only):

```sh
python serve.py 8000
```

Open `http://localhost:8000/`. Add or remove photos and refresh the browser; the server inventories the image folder on every page load. Empty image folders work normally: the editorial placeholders remain and no absent JPGs are requested.

For ordinary static hosting or `python -m http.server 8000`, run `python sync_images.py` whenever you add, rename or delete photographs. Then refresh the browser (Ctrl+F5 if cached). The generated `js/image-manifest.js` must be deployed together with your images. Running `python build.py` also refreshes the inventory. The included static inventory is empty because no photos are supplied. An out-of-date inventory can still cause a 404 if it lists a file that was subsequently removed; the visual fallback remains in place. A corrupt image also falls back to the artwork. No third-party placeholder images are used.

The folder containing `index.html` is the web root. Deploy the same folder to any static hosting service after syncing the inventory. The preview server is local development only, not a production hosting service.

## Maintain and extend

- `build.py`: shared page shell, navigation, footer, bilingual copy, page layouts and reusable components. Edit here for global changes; run `python build.py` afterward. Generated HTML is also editable directly, but regeneration overwrites direct changes.
- `content.json`: ordered portfolio entries (file, English caption, Danish caption) and session packages. Add entries here and regenerate. The homepage automatically shows the first three. All 14 original image slots are preserved.
- `css/site.css`: design tokens at the top, component styles, fluid typography and grid breakpoints. Set the palette in `:root` and `[data-theme=dark]`.
- `sync_images.py`: regenerate the static photo inventory after image changes.
- `serve.py`: local preview with automatic image inventory.
- `js/image-manifest.js`: generated list of available photos; do not edit manually.
- `js/inquiry-pdf.js`: browser-only PDF rendering and export; the export palette follows the light website theme. The PDF uses rasterized pages, so text is not selectable.
- `js/site.js`: shared drawer, theme, language, price formatting, image loading, keyboard lightbox and local inquiry handling.
- `js/config.js`: illustrative fixed exchange rates, not current market rates.
- `images/`: supply owned/licensed photography. Existing V5 filenames are retained for drop-in compatibility, but they are never presented as country captions. You may change paths in `content.json` to neutral names. Update individual photo paths in `build.py` for the main, about and contact images.

## Photographs to add

- `images/hero.jpg`, `images/aunim-portrait.jpg`, `images/about-1.jpg`, `images/about-2.jpg`, `images/contact.jpg`
- Portfolio files listed in `content.json`.

Prefer optimized JPEG or WebP (update paths when changing extension), with 1200–1800 px long edge for most images. Check crops and write accurate alt text/captions for the actual photos before publication. The original source contained no photographs.

## Inquiry and price behavior

The contact form validates, previews, downloads a branded, paginated A4 PDF directly (light, print-friendly theme). No delivery endpoint, email address, social account or phone number is configured; no inquiry is submitted. Connect a verified contact service before accepting live inquiries. The previous demo USD amounts and package inclusions are retained; verify them and the conversion assumptions. No external rate service is called.

## Before publishing

Confirm the studio name and custom geometric mark, the proposed copy, Danish wording, all photos and pricing. Trademark availability and worldwide originality are not guaranteed. Add appropriate privacy/legal notices when introducing data collection. Test actual deployment, real images, browser storage and cross-page navigation on the intended host, especially Safari/iOS. This static site does not include a CMS or booking backend.

## Previous V7 QA and Ivory update

Original V7 inline Chromium tests at 320, 390, 768, 1024, 1440 px on all five pages, English/Danish switch, light/dark theme, drawer open/close/Escape, currency calculations, contact inquiry validation/preview/download, and gallery viewer with a synthetic image fixture. PDF download was checked using a normal inquiry and a long, multi-page inquiry; the one-page PDF was rendered and visually inspected. No horizontal overflow or JavaScript exceptions in these tests. Direct local HTTP browser navigation was blocked by the test environment; actual hosting, cross-page persistence, Safari/iOS and real-image rendering still need live verification.

V7.1 changes only the color palette, including the favicon and inquiry PDF. The existing layout, photo sizes and image inventory are retained.

Ivory update QA: repeated inline Chromium tests at all five viewport widths, verified theme/language switching, drawer, empty image inventory, sample gallery lightbox and inquiry PDF downloads (normal and multi-page). Live hosting and Safari/iOS remain unverified.

## V7.2 Espresso palette

Warm ivory remains the foundation. Rose accents are replaced by tobacco brown, espresso, and sand, including placeholders, dark theme, favicon, print styling, and PDF export. Existing image paths, responsive ratios, contact behavior, and local preview workflow are unchanged.

## V7.3 — Contact experience and delivery configuration

The Contact page is now a clear booking entry point. Visitors can contact the photographer directly (email, WhatsApp, Instagram) or review a structured inquiry and choose a delivery channel. PDF and copy are secondary actions. All contact details start empty; no fictional destinations are shipped. Unconfigured channels are hidden and a clear notice appears if none is available.

Edit `js/config.js` once you have verified the studio details:

- `email`: the public business email address.
- `whatsapp`: international phone digits only (country code followed by number, no plus sign or leading local zero).
- `instagram`: the verified Instagram username, without `@`.
- `inquiryEndpoint`: optional public HTTPS URL or same-origin absolute path for a real booking form backend. Keep empty until connected and tested.

Email and WhatsApp open a prefilled message; the visitor must send it. Instagram opens the actual profile; visitors can copy and paste their inquiry into a DM. Saving a PDF never sends it. Some apps limit the length of prefilled messages; Copy details is the fallback. No delivery status is inferred from opening an app.

For direct website submission, implement a POST endpoint that accepts JSON fields `name`, `email`, optional `date`, `location`, `phone`, `guests`, `package`, `message`, and `session`, `language`. Validate and limit data server-side, apply spam/rate controls and privacy safeguards, and deliver/store the inquiry reliably. Return HTTP 2xx with JSON `{ "success": true }` only after durable acceptance. Configure CORS for the actual website origin if cross-origin. On other responses the page reports unconfirmed delivery, not success. The endpoint is not implemented in this static package. Never put private credentials in `config.js`. Confirm the destination by sending a real test inquiry before publication; add an appropriate privacy notice and retention policy.

No build is required after changing config.js. Use `python serve.py 8000` for local previews. `python build.py` regenerates the HTML with the contact features retained. Before publishing, configure at least one real contact channel or the submission endpoint; otherwise the site cannot receive inquiries.

## V7.4 — Quiet editorial

Restores the reference-inspired ivory, charcoal, muted taupe and warm gray palette, serif wordmark, full-width photo hero, rectangular image frames and staggered mobile selected-stories layout. Original V7.3 contact configuration and delivery logic are retained. The hero headline was rewritten rather than copying the older tagline. The full-bleed hero is a fluid crop; the previous 2000 x 2400 JPEG is still accepted, but a wide composition or separate desktop crop may work better on wide displays. The first two featured mobile cards now display at 3:4 rather than 4:5; the third remains 5:4. Existing image paths and original source files remain compatible.

QA: inline Chromium rendering at 320, 390, 547, 768, 1024 and 1440 px across all five pages, drawer, language, theme, inquiry preview and valid PDF download. No horizontal overflow or JavaScript exceptions in these checks. The network test environment blocks direct HTTP browser navigation, so actual hosting, live contact delivery and Safari/iOS must still be verified.

## V7.5 — Signature wordmark
Restores the original geometric A symbol and bold sans-serif wordmark in the header, drawer and inquiry preview/export. The V7.4 editorial layout, colors, contact configuration and photography slots are unchanged.
