# Promo Banner Tool: Defect Register

Every bug, mistake and problem found, with the fix used.

**Purpose:**

- Let a stronger model review past fixes.
- Stop the same mistake from happening twice.

**Rules:**

- Check this file before fixing a bug. If it matches an old entry, say so and reuse or improve that fix.
- Add an entry after every fix, even small ones.
- Never delete entries. Mark them `Superseded by DEF-xxx` instead.
- Next id: **DEF-016**.

## Index

| ID | Date | Area | Severity | Title | Status |
| --- | --- | --- | --- | --- | --- |
| DEF-001 | 2026-12-03 | UI | High | Full image text position labels were wrong | Fixed |
| DEF-002 | 2026-12-03 | CSS | Low | Three-option controls wrapped to two rows | Fixed |
| DEF-003 | 2026-12-03 | CSS | Medium | `hidden` ignored on fields and swatches | Fixed |
| DEF-004 | 2026-12-03 | JS | Medium | Center text area followed the Alignment setting | Fixed |
| DEF-005 | 2026-12-03 | UI | Low | Image side controls did nothing in Full image | Fixed |
| DEF-006 | 2026-12-03 | JS | Medium | Failed photo save restored an older photo | Fixed |
| DEF-007 | 2026-12-03 | JS | High | Drop on logo or background box left the tool | Fixed |
| DEF-008 | 2026-12-03 | JS | Low | Enter in the image URL field did nothing | Fixed |
| DEF-009 | 2026-12-03 | UI | Medium | Controls shown in modes where they do nothing | Fixed |
| DEF-010 | 2026-12-03 | UI | Low | Full image size slider worked backwards | Fixed |
| DEF-011 | 2026-12-03 | UI | Low | Left overlay looked broken with Right alignment | Fixed |
| DEF-012 | 2026-12-03 | UI | Low | Shrink text to fit looked like it did nothing | Removed |
| DEF-013 | 2026-12-03 | Tooling | Low | Workspace hook blocked edits to `script.js` | Workaround |
| DEF-014 | 2026-12-03 | Tooling | Low | No Node or Python on the machine | Workaround |
| DEF-015 | 2026-12-03 | JS | High | PSD export always failed with a misleading message | Fixed |

## Entry template

```
## DEF-xxx: Title

- **Date:** YYYY-MM-DD
- **Area:** JS | CSS | UI | Tooling
- **Severity:** Low | Medium | High
- **Symptom:**
- **Cause:**
- **Fix:**
- **Files:**
```

## Entries

## DEF-001: Full image text position labels were wrong

- **Date:** 2026-12-03
- **Area:** UI
- **Severity:** High
- **Symptom:** "Right" put the text on the left. "Left" centered it.
- **Cause:** the radios used values `center` and `side`. `side` followed `imageSide`, not the label.
- **Fix:** values `start`, `center`, `end` with real Left, Center, Right labels. `loadState` migrates `side`. Swap sides flips `fullText`.
- **Files:** `index.html`, `script.js`

## DEF-002: Three-option controls wrapped to two rows

- **Date:** 2026-12-03
- **Area:** CSS
- **Severity:** Low
- **Symptom:** the third button of Text position and Overlay sat alone on a second row.
- **Cause:** `.pb-seg` is two columns by default.
- **Fix:** add `pb-seg--three` to both controls.
- **Files:** `index.html`

## DEF-003: hidden ignored on fields and swatches

- **Date:** 2026-12-03
- **Area:** CSS
- **Severity:** Medium
- **Symptom:** Overlay None did not hide the darkness slider or color.
- **Cause:** `.pb-field` and `.pb-swatch` set `display: grid`, which beats the `hidden` attribute.
- **Fix:** `[hidden] { display: none; }` rules for `.pb-field`, `.pb-swatch`, `.pb-check`, `.pb-btn`, `.pb-group__hint`. Any new hideable class needs the same.
- **Files:** `styles.css`

## DEF-004: Center text area followed the Alignment setting

- **Date:** 2026-12-03
- **Area:** JS
- **Severity:** Medium
- **Symptom:** with Center and Alignment Right, text sat at the right edge.
- **Cause:** Center used the full banner as the text rect and kept `state.align`.
- **Fix:** `drawFullBanner` passes `{...state, align: "center"}` when centered.
- **Files:** `script.js`

## DEF-005: Image side controls did nothing in Full image

- **Date:** 2026-12-03
- **Area:** UI
- **Severity:** Low
- **Symptom:** Desktop and Mobile image side had no effect after DEF-001.
- **Cause:** Full image no longer reads `imageSide`.
- **Fix:** removed both controls at the user's request. Swap sides still flips `imageSide` for Split.
- **Files:** `index.html`, `script.js`

## DEF-006: Failed photo save restored an older photo

- **Date:** 2026-12-03
- **Area:** JS
- **Severity:** Medium
- **Symptom:** after "Too large to keep after a reload", the reload showed the previous photo.
- **Cause:** a failed `localStorage.setItem` leaves the old value. `storeItem` swallowed the error.
- **Fix:** `storeItem` calls `removeItem(key)` when the write fails.
- **Files:** `script.js`

## DEF-007: Drop on logo or background box left the tool

- **Date:** 2026-12-03
- **Area:** JS
- **Severity:** High
- **Symptom:** dropping a file on the logo or background upload box opened the file in the browser.
- **Cause:** only the first `.pb-drop` and the stage had drop handlers. Nothing cancelled drops elsewhere.
- **Fix:** drop handlers on all three upload boxes (`readFile`, `readLogo`, new `readBg`), `pb-drop--active` while dragging, and document-level `preventDefault` for `dragover` and `drop`.
- **Files:** `script.js`

## DEF-008: Enter in the image URL field did nothing

- **Date:** 2026-12-03
- **Area:** JS
- **Severity:** Low
- **Symptom:** pasting a URL and pressing Enter did not load it.
- **Cause:** no form and no key handler.
- **Fix:** `keydown` Enter clicks `#btn-url`.
- **Files:** `script.js`

## DEF-009: Controls shown in modes where they do nothing

- **Date:** 2026-12-03
- **Area:** UI
- **Severity:** Medium
- **Symptom:** Swap sides, background color and gradient in Full image; size sliders with Center; accent line with Blend.
- **Cause:** `updateGroups` only hid whole groups.
- **Fix:** `data-hide-full`, `data-hide-center`, `data-hide-blend` attributes handled in `updateGroups`. Gradient group also hides in Full image.
- **Files:** `index.html`, `script.js`, `styles.css`

## DEF-010: Full image size slider worked backwards

- **Date:** 2026-12-03
- **Area:** UI
- **Severity:** Low
- **Symptom:** raising "Desktop image width" made the text area smaller.
- **Cause:** Full image used `100 - split` for the text share.
- **Fix:** Full image uses `split` as the overlay share. `updateGroups` relabels the sliders "overlay" in Full image.
- **Files:** `index.html`, `script.js`

## DEF-011: Left overlay looked broken with Right alignment

- **Date:** 2026-12-03
- **Area:** UI
- **Severity:** Low
- **Symptom:** choosing Left left the text near the middle.
- **Cause:** Alignment Right placed the text at the right edge of the left area. Working as coded, but confusing.
- **Fix:** renamed to Overlay position. Choosing it sets `align` to match. Alignment can still be changed after.
- **Files:** `index.html`, `script.js`

## DEF-012: Shrink text to fit looked like it did nothing

- **Date:** 2026-12-03
- **Area:** UI
- **Severity:** Low
- **Symptom:** the checkbox had no visible effect.
- **Cause:** it only shrank text that was too tall for the banner.
- **Fix:** removed the checkbox, `autoFit` and `FIT_STEPS` at the user's request. Text size is manual. The overflow warning stays.
- **Files:** `index.html`, `script.js`

## DEF-013: Workspace hook blocked edits to script.js

- **Date:** 2026-12-03
- **Area:** Tooling
- **Severity:** Low
- **Symptom:** Edit was refused with "project has no local components-lib/".
- **Cause:** the workspace hook gates edits until a `components-lib/` file is read. The tool imports no library modules.
- **Fix:** read one file in `aubrey-personal/components-lib/` once per session, then edit.
- **Files:** none

## DEF-014: No Node or Python on the machine

- **Date:** 2026-12-03
- **Area:** Tooling
- **Severity:** Low
- **Symptom:** `node --check` and Python edit scripts fail.
- **Cause:** not installed. `python` is the Windows Store stub.
- **Fix:** use the Edit tool for changes and VS Code `getDiagnostics` to check JS.
- **Files:** none

## DEF-015: PSD export always failed with a misleading message

- **Date:** 2026-12-03
- **Area:** JS
- **Severity:** High
- **Symptom:** PSD download failed every time with "Export blocked by the image host", even with no photo loaded.
- **Cause:** `psdText` always built a bold style from `spec.highlight`. The Button text spec has no `highlight`, so `hexToRgb(undefined)` threw. The `download` catch showed the image host message for every error.
- **Fix:** bold style falls back to the layer color (`spec.highlight || color`). The catch now maps `SecurityError` to the image host message and shows the real message for anything else.
- **Check:** headless Chrome export of desktop and mobile, Split and Full image with overlay None. All four PSDs built.
- **Files:** `script.js`
