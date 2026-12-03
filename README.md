# Promo Banner Tool

A browser tool for building promo banners in two sizes at once:

- **Desktop:** 1920 x 600
- **Mobile:** 800 x 800

It runs on plain HTML, CSS, and vanilla JavaScript. There is no build step and nothing to install.

## Getting started

1. Clone the repo.
2. Open `index.html` in a browser, or serve the folder with any static server.

```bash
npx serve .
```

## Features

- **Image:** upload a file, paste a URL, or pick from ImageKit. Set focus point and zoom separately for desktop and mobile.
- **Layout:** image left or right, split position, divider shapes and angle, accent stripe, and a full-image mode with overlay.
- **Text side background:** solid color, patterns (including holiday patterns), or a background image.
- **Text:** eyebrow, headline, body, and button. Wrap words in `*stars*` to make them bold. Adjust scale, spacing, alignment, and shadow.
- **Fonts:** Google Fonts serif and sans families, each with matching weights.
- **Logo:** upload or pick from ImageKit, with size, position, and an all-white option.
- **Colors:** swatches for text, button, accent, and background.
- **History:** undo and redo (Ctrl+Z / Ctrl+Y), up to 50 steps.
- **Autosave:** settings and images are kept in `localStorage` between visits.
- **Export:** download each banner, or both at once, as **WebP** or layered **PSD**.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Markup for the toolbar, control panel, and previews |
| `styles.css` | Tool styles |
| `script.js` | Rendering, controls, history, and export |

## External dependencies

All loaded from CDNs at runtime:

- [Google Fonts](https://fonts.google.com/) and Material Symbols
- [ag-psd](https://github.com/Agamnentzar/ag-psd), loaded only when exporting PSD

## ImageKit picker

The "Choose from ImageKit" picker reads a folder list from `window.DESIGN_STUDIO_IMAGES`, loaded by `../design-studio/image-library.js`. That file is not part of this repo. Without it, the picker reports that no library was found, and uploads and URLs still work.

To use the picker, provide a script that sets:

```js
window.DESIGN_STUDIO_IMAGES = {
  folders: [
    {
      path: "/brand/logos",
      files: [{name: "logo.png", url: "https://ik.imagekit.io/..."}],
    },
  ],
};
```

## Accessibility

- Keyboard operable controls with visible focus states
- Skip link to the previews
- Screen reader announcements for loads, downloads, and errors
- Respects `prefers-reduced-motion`
