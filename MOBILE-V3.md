# Aunim - Mobile editorial V3

Start the server inside this folder, not its parent: `python -m http.server 8000`. Open http://localhost:8000.

## Optional temporary photography
No photos are bundled. In PowerShell, from this directory, run:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\setup-demo-photos.ps1
```

This downloads five Pexels sample photos into `images/demo/`. Only missing real hero / selected portfolio images use these samples. The samples are visibly labeled, including in the photo viewer. They are not Aunim's work, and the portfolio filenames are internal identifiers, not claims about the locations of these stock photos. Delete `images/demo/` before publishing. Never present stock images as your own work. The script does not change the machine execution policy permanently; alternatively manually download each source and save to the named demo path. If downloading fails, use the Pexels page manually.

| File in images/demo/ | Source |
|---|---|
| hero.jpg | https://www.pexels.com/photo/36701597/ - Blanca Isela |
| dhaka-1.jpg | https://www.pexels.com/photo/34274524/ - begum bodur |
| denmark-1.jpg | https://www.pexels.com/photo/36232635/ - eduardo199o9 |
| destination-1.jpg | https://www.pexels.com/photo/37907799/ - Alexander Mass |
| denmark-2.jpg | https://www.pexels.com/photo/36644413/ - Oktay Koseoglu |

License: https://www.pexels.com/license/ . No sample photographer portrait is provided; use your own.

## Replace with your photographs
- `images/hero.jpg`: preferably a horizontal wide photo with subject away from the lower-left text, and sufficient space around the central subject to crop vertically on phones. Try 2400 x 1600, compressed below 600 KB.
- `images/portfolio/*.jpg`: see images/README.md for all paths. Real files always take precedence over demo photos. Aim for 1200 px wide and 150-350 KB.
- `images/aunim-portrait.jpg`, `images/about-1.jpg`, `images/about-2.jpg`, `images/contact.jpg`: use your own images.
- Adjust `.hero-photo img { object-position: ... }` in css/mobile-editorial.css to suit the actual subject. The mobile rule overrides the desktop one.

## Maintenance
`css/mobile-editorial.css` is the new art direction, loaded after `css/style.css` on all pages. `js/translations.js` holds English/Danish text, `js/config.js` contains contact details and exchange rate fallback, `js/preferences.js` handles startup preferences, `js/main.js` handles all interactions. Prices and contact details are examples and must be verified. Booking uses email/print, not server-side submission. Keep all scripts and styles together when replacing the older version.
