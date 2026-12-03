# Promo Banner Tool: Roadmap

What the tool does today and what could come next. Update after every feature.

## Goal

Make matching desktop and mobile promo banners fast, without opening Photoshop, and hand off editable PSDs when needed.

## Where it stands today (2026-12-03)

- **Formats:** desktop 1920x600 and mobile 800x800 from one set of settings.
- **Layouts:** Split (photo plus text side, 9 divider shapes, accent line, color, pattern or image background) and Full image (overlay Left, Center or Right; Fade, Solid or None).
- **Text:** eyebrow, headline, body, button, `*bold*` highlights, alignment, size, spacing, shadow, 31 Google Fonts with weights.
- **Logo:** upload or ImageKit, size, position, white version, mobile toggle.
- **Images:** upload, drop, URL with Enter, ImageKit picker with Brands group.
- **Export:** WebP and layered PSD, one or both formats.
- **History:** undo and redo, 50 steps. Settings and photos saved in the browser.
- **Hosting:** GitHub Pages, with the ImageKit list bundled.

## Shipped

### v1: First release (2026-12-03)

- Published to GitHub with README.

### v2: Picker cleanup (2026-12-03)

- Removed Electronics, Promotions, `dcii/` and two `generic/other` folders from the picker.
- New Brands group with brand names.
- Larger, darker picker group headings.
- Bundled `image-library.js` so the picker works on GitHub.

### v3: Full image controls (2026-12-03)

- Overlay position: Left, Center, Right. Alignment follows it.
- Overlay None.
- Removed Desktop and Mobile image side controls and Shrink text to fit.
- Controls hide when they do nothing in the current mode.
- Size slider sets the overlay share in Full image and is labeled that way.

### v4: Fixes (2026-12-03)

- Drop on the logo and background boxes. Drops elsewhere no longer leave the tool.
- Failed photo saves no longer restore an older photo.
- Enter loads the image URL.

### v5: PSD export fix and docs (2026-12-03)

- PSD export works again. The button text layer crashed every export (DEF-015).
- Export errors name the real cause.
- Added START-HERE, runbook, architecture, roadmap, security, defect register and CLAUDE.md.

## Next up

1. **Copy the ImageKit list automatically.** A small script that copies `design-studio/image-library.js` here and pushes, so the two tools never drift.
2. **Pin ag-psd with SRI.** Add an `integrity` hash to the PSD library script (SEC-03).
3. **Check PSD text position.** Export a PSD and a WebP and compare. Box text may sit a few pixels off.
4. **Content Security Policy.** Limit scripts, fonts and images to known hosts (SEC-09).

## Ideas

- Separate overlay position for desktop and mobile.
- Saved presets per client (colors, fonts, logo).
- More sizes (for example 1200x628 social, 300x250 ad).
- Re-add separate desktop and mobile image sides in Split if needed.
