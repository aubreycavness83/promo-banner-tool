# Promo Banner Tool: Runbook

The short version of every feature.

## Open it

- **On your computer:** double-click `promo-banner-tool/index.html`.
- **Online:** https://aubreycavness83.github.io/promo-banner-tool/

Your settings are saved separately in each. They do not carry over.

## Image

- **Upload:** click the upload box or drop a file on it. You can also drop a file on the previews.
- **Link:** paste an image link and press Enter or click **Load**.
- **ImageKit:** click **Choose from ImageKit**. Pick a folder on the left or search by file name.
  - Folders are grouped: Heroes, Appliances, Furniture, Mattresses, Services, CI, Brands, Logos.
  - **Brands** lists each brand by name (GE, KitchenAid, La-Z-Boy and so on).
- **Image crop:** focus left and right, focus up and down, and zoom. Desktop and mobile each have their own.
- **Remove image** clears the photo.

## Layout

### Split

- **Swap sides** (top bar) puts the photo on the other side. Desktop and mobile flip together.
- **Desktop image width** and **Mobile image height** set how much room the photo gets.
- **Divider angle:** pick a shape (Straight, Slant, Blend and six more) and an angle.
  - **Accent line** adds a colored line along the divider. Hidden for Blend.
- **Text side background:** Color, Pattern or Image.
  - **Pattern:** pick one, then set its color, strength and size.
  - **Image:** upload or drop a background photo, then set how much color covers it.
  - The base color and the gradient are in **Colors**.

### Full image

- **Overlay position:** Left, Center or Right. Also sets the text **Alignment** to match. You can change Alignment after.
- On mobile, Left is the top and Right is the bottom.
- **Desktop overlay width** and **Mobile overlay height** set how much room the text gets. Hidden for Center.
- **Overlay:** Fade, Solid or None. **Overlay darkness** and **Overlay color** hide for None.

## Text

- Eyebrow, headline, body text and button text.
- `*Stars*` around words make them bold in the Highlight color.
- **Show button**, **Show body text on mobile**, **Uppercase eyebrow**.
- **Alignment**, **Text size**, **Text block spacing**, **Text shadow**.
- **Fonts:** a heading font and a body font, each with its own weight.

## Logo

- Upload, drop or pick from ImageKit.
- Size, above or below the text, and alignment.
- **Make logo white** turns it all white. **Show logo on mobile** hides it on mobile when off.

## Colors

- Background (Split only), eyebrow, headline, body, highlight, button and button text.
- **Gradient background** (Split only) adds a second color and a direction.

## Download

1. Pick **WebP** or **PSD** in the top bar.
2. Click **Download both**, or the download button under one preview.

Files are named `<headline>-desktop-1920x600` and `<headline>-mobile-800x800`.

PSD files keep each part on its own layer: Image, Background, Pattern, Overlay, Accent line, Logo, and one text layer each for Eyebrow, Headline, Body and Button.

## Undo, redo and clear

- **Undo** Ctrl+Z, **Redo** Ctrl+Y, 50 steps. Photo uploads are not part of undo.
- **Clear** removes everything after a warning.

## Refresh the ImageKit folders

1. In Design Studio, refresh the ImageKit folders.
2. Copy `design-studio/image-library.js` into `promo-banner-tool/`.
3. Push to GitHub.
