# Promo Banner Tool: Security

Security concerns, how each is handled, and what is still open. Review when touching storage, file loading, external scripts, image hosts or export.

## Threat model

- Single-user design tool. Opened from disk (`file://`) or GitHub Pages (`aubreycavness83.github.io`, static files only).
- Everything in the repo is public, including `image-library.js`.
- No server, no login, no forms. Nothing is sent anywhere except requests for fonts, the PSD library and images.
- No secrets or API keys in the tool.

Storage keys (all `localStorage`): `promo-banner-state`, `promo-banner-image`, `promo-banner-logo`, `promo-banner-bg`. Every photo write goes through `storeItem`.

## Summary

| ID | Concern | Status |
| --- | --- | --- |
| SEC-01 | HTML injection | Mitigated |
| SEC-02 | Untrusted values from `localStorage` | Mitigated |
| SEC-03 | Third-party script (ag-psd from unpkg) | Open |
| SEC-04 | Google Fonts requests | Accepted |
| SEC-05 | Remote images and canvas export | Mitigated |
| SEC-06 | Public ImageKit URL list | Accepted |
| SEC-07 | Photos stored in shared origin storage | Accepted |
| SEC-08 | Files dropped on the page | Mitigated |
| SEC-09 | No Content Security Policy | Open |

## Details

### SEC-01: HTML injection

- **Risk:** user text or folder names placed in the page as HTML could run script.
- **Handling:** no `innerHTML` anywhere. The picker and pickers are built with `createElement` and `textContent`. Banner text is drawn on canvas.

### SEC-02: Untrusted values from localStorage

- **Risk:** edited or old saved state could break drawing.
- **Handling:** `pickValid` keeps only keys in `DEFAULTS` with the same type. `loadState` resets unknown `format` and `fullText`. Bad JSON falls back to defaults. Other fixed-choice settings fall through to a `default` branch when drawn.

### SEC-03: Third-party script (ag-psd)

- **Risk:** `https://unpkg.com/ag-psd@20.2.1/dist/bundle.js` loads on the first PSD export. A compromised CDN could run script.
- **Handling:** version is pinned and the script loads only on demand.
- **Open:** no `integrity` hash. Fix: add SRI, or bundle a local copy.

### SEC-04: Google Fonts requests

- **Risk:** Google sees the visitor's IP address.
- **Accepted:** fonts are required for the banners.

### SEC-05: Remote images and canvas export

- **Risk:** a remote image without CORS taints the canvas and breaks export.
- **Handling:** remote images load with `crossOrigin = "anonymous"`. A failed export is caught and announced.

### SEC-06: Public ImageKit URL list

- **Risk:** `image-library.js` publishes every ImageKit image URL (887 images) to anyone who can see the repo.
- **Accepted:** the user chose to publish it on 2026-12-03. The file holds no keys. Design Studio's own repo still ships an empty stub.

### SEC-07: Photos in shared origin storage

- **Risk:** on Pages, other repos on `aubreycavness83.github.io` can read this tool's storage.
- **Accepted:** single owner, no sensitive data.

### SEC-08: Files dropped on the page

- **Risk:** a drop outside a drop zone made the browser open the file and leave the tool.
- **Handling:** the document cancels `dragover` and `drop`. Only the stage and upload boxes read files, and only image types are accepted (DEF-007).

### SEC-09: No Content Security Policy

- **Open:** the page has no CSP. Fix: a `<meta http-equiv="Content-Security-Policy">` allowing `self`, `fonts.googleapis.com`, `fonts.gstatic.com`, `unpkg.com`, `ik.imagekit.io`, `data:` and `blob:`. Uploaded images and link-loaded images from other hosts need `img-src` to stay open, or link loading must be limited.
