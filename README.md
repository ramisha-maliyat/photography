# Aunim Photography — V11 Refined Spacing

Complete static five-page site, ready for deployment to Vercel. No npm install or framework required. The original V8 site design, bilingual language, light/dark theme, contact form, pricing, and photo viewer are preserved.

## Preview locally

Extract the ZIP and open the folder containing `index.html`. Run `python serve.py 8000`, then visit `http://localhost:8000/`. To deploy, replace the existing website files in the Vercel-linked repository, keeping its `.git` folder. The extracted directory containing `index.html` is the static site root.

## V11 changes

- Reduced oversized vertical padding on all five pages, including the portfolio introduction, album grid, awards, intention statement, about, contact, sessions, and booking invitation. The full-screen hero and photo viewer are preserved. All five pages now use `css/site.css?v=11` to refresh cached styles.
- Every nonempty immediate subfolder of `images/weddings/` is now an album. The server discovers new folders, images, deletions and renames; no changes to HTML, JavaScript or JSON are needed. The album title, cover, photograph count and viewer are generated automatically. Both Home and Portfolio display all discovered albums.
- Local `serve.py` scans for changes on each HTML refresh and rebuilds Home/Portfolio only if needed. Vercel runs the same build automatically on deployment with the included `vercel.json`; it publishes `dist/` containing only website pages and assets.

## Add photographs or create an album

Run `python serve.py 8000` from the extracted project root (Python 3.9+). Keep that terminal open. Copy photos into an existing folder or create a new folder and refresh the website. Example:

```text
images/weddings/
  jonathan-michelle/
    01.jpg
    02.jpg
    ...
    11.jpg
  Maya & Alex/
    01.jpg
    02.jpg
    03.jpg
```

- Each nonempty folder creates one album. Existing thematic albums are also normal folders, so adding photos to them works in exactly the same way. Empty folders are ignored.
- The first sorted image is the cover. Filenames are sorted naturally (1, 2, 10). The displayed count and the viewer update automatically. All photos in the album can be browsed using arrows, thumbnails, swipe and the optional slideshow.
- Supported extensions: `.jpg`, `.jpeg`, `.png`, `.webp`, `.avif` (case-insensitive). Use optimized JPEG or WebP images around 1200–1800 pixels on the longest edge for faster loading. Images in subfolders within an album are included in the same album.
- New album titles are derived from folder names. For example, `Maya & Alex` displays exactly that name. Existing album names and translations are retained from `content.json`; no entry is required for a new folder.
- The original five thematic albums are retained as editable folders, not misattributed to the named couples. The five named wedding folders are ready for the original files. Once you have added the real wedding photos, remove the thematic album folders if you no longer want them shown. Hero assets live separately in `images/portfolio/` and `images/hero.jpg`, so deleting a thematic album does not break the hero.
- When previewing via another static server or opening HTML files directly, run `python build.py` after image changes. A static browser cannot inspect the local file system automatically.

### Deploying on Vercel

Commit/push the new or changed photo folders and website source to the connected Git repository. Vercel's next deployment will regenerate the album list automatically. The included `vercel.json` selects framework Other (null), build command `python3 build.py --publish`, and output directory `dist`. If the project's settings override these values, set them accordingly. No npm dependencies or database are needed. Local file changes are not visible on the live website until committed and deployed. You can run `python build.py --publish` locally to verify the deployment output.

## Award-winning photograph and original wedding photos

The original marked Instagram photos and original Drive photos were not supplied as usable original files. Add the award photograph by replacing `images/awards/award-winning.jpg` with the actual JPEG. The existing placeholder remains until you supply the original. Alternatively, add one supported image to that folder; the placeholder is ignored during discovery. If there are multiple real award images, set `singleFrame.awardFile` in `content.json`. Optional metadata fields are `awardName`, `awardNameDa`, `awardCaptionEn`, and `awardCaptionDa`.

The original five wedding folders are prepared: `jonathan-michelle`, `hannah-thomas`, `hari-nayanika`, `senia-eric`, and `connor-alexandra`. No public Google Drive gallery links are displayed. All real wedding photos appear directly inside Stories in Frames after being added locally and deployed.

## Retained features

- Full-screen automatic hero slideshow with 3.2-second transitions and no visible controls. Reduced-motion visitors get instant changes rather than fades. Existing hero order is retained.
- Instagram-style three-column album grid, original photo viewer, slideshow, keyboard and mobile swipe navigation.
- Dedicated Awards & Recognition section on Home and Portfolio, English/Danish translation, light/dark theme, pricing and contact pages.

## Other configuration

- `content.json`: hero image order, positions, captions, albums and session package data. The first hero image loads immediately. Add the original marked hero photographs here when available, using exact local filename case.
- `css/site.css`: responsive styles and light/dark theme tokens.
- `js/gallery.js`: automatic hero and album preview behavior.
- `js/site.js`: shared theme, language, drawer, prices and inquiry behavior.
- `js/config.js`: public contact destinations and illustrative fixed currency rates. The source currently has no configured email, WhatsApp, Instagram or submission endpoint. Verify rates and pricing before publication.
- `js/inquiry-pdf.js`: browser-only inquiry PDF export.

Configure the verified public email, WhatsApp (international digits only), Instagram username (without @), or HTTPS/same-origin inquiry endpoint in `js/config.js` before accepting real inquiries. A PDF export or opening a messaging app is not a submitted booking. For direct submission, implement a server-side POST endpoint that validates the JSON inquiry, stores or delivers it reliably, applies spam/rate controls, and returns HTTP 2xx with `{"success":true}` only after durable acceptance. Configure CORS and privacy safeguards as needed. Never add private API keys to client-side JS. No build is required after changing `js/config.js`.

## Verification and limitations

The actual marked Instagram hero photographs and award winner were not supplied as original files. Replace the supplied labeled placeholder before public release. Live Vercel deployment and physical Safari testing are not included. If an old page is visible, confirm the latest deployment and refresh; all five pages use version 11 CSS URLs.
