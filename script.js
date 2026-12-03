(function () {
  "use strict";

  const STORAGE_KEY = "promo-banner-state";
  const IMAGE_KEY = "promo-banner-image";
  const LOGO_KEY = "promo-banner-logo";
  const BG_KEY = "promo-banner-bg";
  const IK_HOST = "https://ik.imagekit.io/";
  const IK_MAX_RESULTS = 200;

  /** Weights each banner font loads, matching Design Studio's FONTS. */
  const ALL_WEIGHTS = ["300", "400", "500", "600", "700", "800"];
  const FONT_WEIGHTS = {
    "Bodoni Moda": ["400", "500", "600", "700", "800"],
    "Cinzel": ["400", "500", "600", "700", "800"],
    "Cormorant Garamond": ["300", "400", "500", "600", "700"],
    "Crimson Text": ["400", "600", "700"],
    "DM Serif Display": ["400"],
    "IBM Plex Serif": ["300", "400", "500", "600", "700"],
    "Libre Baskerville": ["400", "700"],
    "Lora": ["400", "500", "600", "700"],
    "Marcellus": ["400"],
    "Playfair Display": ["400", "500", "600", "700", "800"],
    "PT Serif": ["400", "700"],
    "Bebas Neue": ["400"],
    "Lato": ["300", "400", "700"],
    "Oswald": ["300", "400", "500", "600", "700"],
  };
  const WEIGHT_NAMES = {
    "300": "Light",
    "400": "Regular",
    "500": "Medium",
    "600": "SemiBold",
    "700": "Bold",
    "800": "ExtraBold",
  };

  /**
   * Lists the weights a font has.
   * @param {string} family Font family.
   * @return {!Array<string>} Weights such as "400".
   */
  function weightsOf(family) {
    return FONT_WEIGHTS[family] || ALL_WEIGHTS;
  }

  /**
   * Picks the weight a font has that is closest to the wanted one.
   * @param {string} family Font family.
   * @param {string} wanted Wanted weight.
   * @return {string} Available weight.
   */
  function closestWeight(family, wanted) {
    const target = Number(wanted) || 400;
    return weightsOf(family).reduce((best, weight) =>
      Math.abs(Number(weight) - target) < Math.abs(Number(best) - target) ?
        weight : best);
  }

  /** Same groups as Design Studio's photo picker (IMAGE_CATEGORIES). */
  const IMAGE_CATEGORIES = [
    {group: "Heroes", name: "All heroes",
      match: /hero|aubrey_repo\/applainces$/i},
    {group: "Appliances", name: "Kitchens",
      match: /appliances\/(generic-)?kitchen/i},
    {group: "Appliances", name: "Refrigerators",
      match: /fridge|refrigerat/i},
    {group: "Appliances", name: "Ranges and cooking",
      match: /ranges|cooking/i},
    {group: "Appliances", name: "Dishwashers", match: /dishwasher/i},
    {group: "Appliances", name: "Laundry", match: /laundry/i},
    {group: "Furniture", name: "Living room", match: /living/i},
    {group: "Furniture", name: "Bedroom", match: /furniture\/.*bedroom/i},
    {group: "Furniture", name: "Dining room", match: /dining/i},
    {group: "Furniture", name: "Home office", match: /office/i},
    {group: "Furniture", name: "Patio and outdoor",
      match: /patio|outdoor/i},
    {group: "Furniture", name: "Home accents",
      match: /home-(accents|accessories)/i},
    {group: "Furniture", name: "Youth", match: /youth/i},
    {group: "Mattresses", name: "Mattresses",
      match: /mattresses(\/mattresses)?$/i},
    {group: "Mattresses", name: "Bedding", match: /bedding/i},
    {group: "Services", name: "Delivery", match: /delivery/i},
    {group: "Services", name: "Install and repair",
      match: /install|repair|appliances\/service/i},
    {group: "Services", name: "Consultation", match: /consultation/i},
    {group: "Services", name: "Financing", match: /financing/i},
    {group: "CI", name: "CI sites", match: /\/ci(-sites)?$/i},
    {group: "CI", name: "CI logos", match: /\/ci\/logos$/i},
  ];

  /** Folders left out of the ImageKit picker. */
  const EXCLUDED_FOLDERS = new RegExp([
    "electronics",
    "promo",
    "^/dcii/",
    "^/nmg-bank/generic/other/(email|first-responders)$",
  ].join("|"), "i");

  /** Brand photo folders, one picker entry per brand. */
  const BRAND_FOLDER = /^\/nmg-bank\/brands\/[^/]+\/([^/]+)$/i;

  /** Display names for brand slugs that title case gets wrong. */
  const BRAND_NAMES = {
    "aspenhome": "aspenhome",
    "foa": "Furniture of America",
    "ge": "GE",
    "kitchenaid": "KitchenAid",
    "kta": "KTA",
    "lazboy": "La-Z-Boy",
    "lg": "LG",
    "stearns-foster": "Stearns & Foster",
    "subzero": "Sub-Zero",
    "tempurpedic": "Tempur-Pedic",
  };

  /**
   * Turns a brand folder slug into its display name.
   * @param {string} slug Folder name, such as "steven-silver".
   * @return {string} Brand name, such as "Steven Silver".
   */
  function brandName(slug) {
    const key = slug.toLowerCase();
    return BRAND_NAMES[key] || key.split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
  }

  /** Logo folders, shown first in the logo picker. */
  const LOGO_CATEGORIES = [
    {name: "Brand logos", match: /^\/brand-logos$/i},
    {name: "Brand logos (white)", match: /brand-logos\/white/i},
    {name: "Appliance logos", match: /^\/aubrey_repo\/logos$/i},
    {name: "Financing logos", match: /financing logos/i},
    {name: "CI logos", match: /\/ci\/logos$/i},
    {name: "Other logos", match: /logo/i},
  ];
  const PSD_LIB_URL = "https://unpkg.com/ag-psd@20.2.1/dist/bundle.js";
  const PSD_LOAD_ERROR = "psd-library-unavailable";
  const scratchCtxs = new Map();
  let measureCtx = null;
  const MOBILE_SLOPE = 0.5;

  const FORMATS = {
    desktop: {
      width: 1920,
      height: 600,
      axis: "x",
      padX: 96,
      padY: 56,
      maxText: 820,
      slope: 1,
      sizes: {logo: 64, eyebrow: 22, headline: 76, body: 28, button: 24},
    },
    mobile: {
      width: 800,
      height: 800,
      axis: "y",
      padX: 64,
      padY: 40,
      maxText: 680,
      slope: MOBILE_SLOPE,
      sizes: {logo: 52, eyebrow: 20, headline: 52, body: 24, button: 22},
    },
  };

  const SHAPES = [
    {id: "straight", label: "Straight"},
    {id: "slant", label: "Slant"},
    {id: "slant-reverse", label: "Slant back"},
    {id: "point", label: "Point"},
    {id: "notch", label: "Notch"},
    {id: "curve", label: "Curve"},
    {id: "wave", label: "Wave"},
    {id: "zigzag", label: "Zigzag"},
    {id: "blend", label: "Blend"},
  ];

  const PATTERNS = [
    {id: "halftone", label: "Halftone"},
    {id: "glow", label: "Glow"},
    {id: "fans", label: "Art deco"},
    {id: "pinstripe", label: "Pinstripe"},
    {id: "waves", label: "Waves"},
    {id: "rings", label: "Rings"},
    {id: "diamonds", label: "Lattice"},
    {id: "noise", label: "Grain"},
  ];

  const HOLIDAY_PATTERNS = [
    {id: "snowflakes", label: "Snowflakes"},
    {id: "ornaments", label: "Ornaments"},
    {id: "candycane", label: "Candy cane"},
    {id: "confetti", label: "Confetti"},
    {id: "hearts", label: "Hearts"},
    {id: "shamrocks", label: "Shamrocks"},
    {id: "eggs", label: "Eggs"},
    {id: "stars", label: "Stars"},
    {id: "pumpkins", label: "Pumpkins"},
    {id: "leaves", label: "Leaves"},
  ];

  const HISTORY_LIMIT = 50;
  const DOWNLOAD_GAP_MS = 800;

  const MIME = {
    webp: "image/webp",
    psd: "image/vnd.adobe.photoshop",
  };

  const DEFAULTS = {
    eyebrow: "Limited time",
    headline: "Save up to 30% on kitchen packages",
    body: "Bundle and save on top brands this month only.",
    button: "Shop the sale",
    showButton: true,
    mobileBody: true,
    eyebrowUpper: true,
    align: "left",
    textScale: 100,
    textShadow: 0,
    bgType: "color",
    pattern: "halftone",
    patternColor: "#ffffff",
    patternOpacity: 15,
    patternScale: 100,
    bgImageOverlay: 60,
    headingFont: "Montserrat",
    bodyFont: "Figtree",
    headingWeight: "700",
    bodyWeight: "400",
    layout: "split",
    fullText: "end",
    overlayStyle: "fade",
    overlayOpacity: 70,
    overlayColor: "#0b1620",
    bgColor: "#1f3a5f",
    bgGradient: false,
    bgColor2: "#2a5a84",
    bgAngle: 90,
    logoScale: 100,
    mobileLogo: true,
    logoPosition: "above",
    logoAlign: "text",
    logoWhite: false,
    stackGap: 100,
    eyebrowColor: "#f2c14e",
    headingColor: "#ffffff",
    bodyColor: "#dce5ef",
    highlightColor: "#f2c14e",
    btnBg: "#f2c14e",
    btnText: "#1f3a5f",
    btnShape: "rounded",
    shape: "slant",
    angle: 15,
    accentWidth: 0,
    accentColor: "#f2c14e",
    format: "webp",
    imageUrl: "",
    version: 2,
    desktop: {imageSide: "start", split: 50, focusX: 50, focusY: 50,
      zoom: 100},
    mobile: {imageSide: "start", split: 53, focusX: 50, focusY: 50,
      zoom: 100},
  };

  /**
   * Deep clones plain JSON data.
   * @param {!Object} data The data to clone.
   * @return {!Object} The copy.
   */
  function clone(data) {
    return JSON.parse(JSON.stringify(data));
  }

  /**
   * Keeps only saved keys that exist in the reference with the same type.
   * @param {!Object} src Saved data.
   * @param {!Object} ref Reference defaults.
   * @return {!Object} Merged result.
   */
  function pickValid(src, ref) {
    return Object.keys(ref).reduce((out, key) => {
      const isObj = ref[key] !== null && typeof ref[key] === "object";
      if (isObj && src[key] && typeof src[key] === "object") {
        return {...out, [key]: pickValid(src[key], ref[key])};
      }
      if (!isObj && typeof src[key] === typeof ref[key]) {
        return {...out, [key]: src[key]};
      }
      return out;
    }, ref);
  }

  /**
   * Reads saved settings and merges them over the defaults.
   * @return {!Object} The starting state.
   */
  function loadState() {
    const base = clone(DEFAULTS);
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (!saved || typeof saved !== "object") {
        return base;
      }
      const merged = pickValid(saved, base);
      if (!saved.version) {
        merged.mobile.split = base.mobile.split;
      }
      if (!(merged.format in MIME)) {
        merged.format = base.format;
      }
      if (merged.fullText === "side") {
        merged.fullText = merged.desktop.imageSide === "end" ? "start" : "end";
      }
      if (!["start", "center", "end"].includes(merged.fullText)) {
        merged.fullText = base.fullText;
      }
      return {...merged, version: base.version};
    } catch (err) {
      return base;
    }
  }

  /**
   * Writes a value to localStorage, ignoring quota or privacy errors.
   * @param {string} key Storage key.
   * @param {string} value Value to store.
   * @return {boolean} True when saved.
   */
  function storeItem(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (err) {
      try {
        localStorage.removeItem(key);
      } catch (removeErr) {
        return false;
      }
      return false;
    }
  }

  /**
   * Reads a dotted path from an object.
   * @param {!Object} obj Source object.
   * @param {string} path Path such as "desktop.split".
   * @return {*} The value.
   */
  function getPath(obj, path) {
    return path.split(".").reduce((node, key) => node[key], obj);
  }

  /**
   * Sets a dotted path on an object.
   * @param {!Object} obj Target object.
   * @param {string} path Path such as "desktop.split".
   * @param {*} value New value.
   */
  function setPath(obj, path, value) {
    const keys = path.split(".");
    const last = keys.pop();
    const parent = keys.reduce((node, key) => node[key], obj);
    parent[last] = value;
  }

  /**
   * Builds divider points along the cross axis.
   * Each point is {m, c}: m is the main axis, c the cross axis.
   * @param {{shape: string, s: number, o: number, dir: number,
   *     cross: number}} opts Divider options.
   * @return {!Array<{m: number, c: number}>} Points from c = 0 to cross.
   */
  function getDivider({shape, s, o, dir, cross}) {
    const sample = (fn) => Array.from({length: 49}, (_, i) => {
      const t = i / 48;
      return {m: fn(t), c: t * cross};
    });
    const od = o * dir;
    switch (shape) {
      case "slant":
        return [{m: s + o, c: 0}, {m: s - o, c: cross}];
      case "slant-reverse":
        return [{m: s - o, c: 0}, {m: s + o, c: cross}];
      case "point":
        return [
          {m: s - od, c: 0},
          {m: s + od, c: cross / 2},
          {m: s - od, c: cross},
        ];
      case "notch":
        return [
          {m: s + od, c: 0},
          {m: s - od, c: cross / 2},
          {m: s + od, c: cross},
        ];
      case "curve":
        return sample((t) => s - od + 2 * od * Math.sin(Math.PI * t));
      case "wave":
        return sample((t) => s + o * Math.sin(2 * Math.PI * t));
      case "blend":
        return [{m: s + od, c: 0}, {m: s + od, c: cross}];
      case "zigzag":
        return Array.from({length: 7}, (_, i) => ({
          m: i % 2 === 0 ? s - od / 2 : s + od / 2,
          c: (i / 6) * cross,
        }));
      default:
        return [{m: s, c: 0}, {m: s, c: cross}];
    }
  }

  /**
   * Computes image and text regions for one banner size.
   * @param {{width: number, height: number, axis: string,
   *     slope: number}} dims Canvas size and split axis.
   * @param {{imageSide: string, split: number}} side Layout options.
   * @param {string} shape Divider shape id.
   * @param {number} angle Divider angle in degrees.
   * @return {!Object} Layout with toXY, points, poly, imageRect, textRect.
   */
  function computeLayout(dims, {imageSide, split}, shape, angle) {
    const {width, height, axis, slope} = dims;
    const isX = axis === "x";
    const main = isX ? width : height;
    const cross = isX ? height : width;
    const atStart = imageSide === "start";
    const share = (split / 100) * main;
    const s = atStart ? share : main - share;
    const rad = (angle * Math.PI) / 180;
    const flat = shape === "straight" ? 0 : 1;
    const isBlend = shape === "blend";
    const o = isBlend ?
      main * (0.04 + (angle / 35) * 0.16) :
      (cross / 2) * Math.tan(rad) * slope * flat;
    const dir = atStart ? 1 : -1;
    const points = getDivider({shape, s, o, dir, cross});
    const ms = points.map(({m}) => m);
    const minM = Math.min(...ms);
    const maxM = Math.max(...ms);
    const edge = atStart ? 0 : main;
    const poly = [{m: edge, c: 0}, ...points, {m: edge, c: cross}];
    const toXY = ({m, c}) => (isX ? [m, c] : [c, m]);
    const toRect = (m0, m1) => (isX ?
      {x: m0, y: 0, w: m1 - m0, h: cross} :
      {x: 0, y: m0, w: cross, h: m1 - m0});
    return {
      toXY,
      points,
      poly,
      isX,
      blend: isBlend ? {from: s - o * dir, to: s + o * dir} : null,
      imageRect: atStart ? toRect(0, maxM) : toRect(minM, main),
      textRect: atStart ? toRect(maxM, main) : toRect(0, minM),
    };
  }

  /**
   * Traces a polyline path on the context.
   * @param {!CanvasRenderingContext2D} ctx Context.
   * @param {!Array<!Array<number>>} pts XY pairs.
   */
  function tracePath(ctx, pts) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
  }

  /**
   * Draws an image to fill a rect, like object-fit: cover.
   * @param {!CanvasRenderingContext2D} ctx Context.
   * @param {!HTMLImageElement} img Loaded image.
   * @param {{x: number, y: number, w: number, h: number}} rect Target.
   * @param {{focusX: number, focusY: number, zoom: number}} crop Crop.
   */
  function drawCover(ctx, img, rect, {focusX, focusY, zoom}) {
    const {x, y, w, h} = rect;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const scale = Math.max(w / iw, h / ih) * (zoom / 100);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = x + (w - dw) * (focusX / 100);
    const dy = y + (h - dh) * (focusY / 100);
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  /**
   * Draws a neutral placeholder when no image is loaded.
   * @param {!CanvasRenderingContext2D} ctx Context.
   * @param {{x: number, y: number, w: number, h: number}} rect Target.
   */
  function drawPlaceholder(ctx, rect) {
    const {x, y, w, h} = rect;
    ctx.fillStyle = "#d4dae2";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#c5ccd6";
    ctx.lineWidth = 2;
    const step = 40;
    const count = Math.ceil((w + h) / step);
    Array.from({length: count}, (_, i) => i * step).forEach((d) => {
      ctx.beginPath();
      ctx.moveTo(x + d, y);
      ctx.lineTo(x + d - h, y + h);
      ctx.stroke();
    });
    ctx.fillStyle = "#5b6575";
    ctx.font = "600 28px \"Figtree\", sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Add an image", x + w / 2, y + h / 2);
  }

  /**
   * Wraps text into lines that fit a width. Honors manual line breaks.
   * @param {!CanvasRenderingContext2D} ctx Context with font set.
   * @param {string} text Text to wrap.
   * @param {number} maxWidth Max line width.
   * @return {!Array<string>} Lines.
   */
  function wrapText(ctx, text, maxWidth) {
    return text.split("\n").flatMap((para) => {
      const words = para.split(/\s+/).filter(Boolean);
      return words.reduce((lines, word) => {
        const last = lines[lines.length - 1];
        const test = last ? `${last} ${word}` : word;
        if (!last || ctx.measureText(test).width <= maxWidth) {
          return [...lines.slice(0, -1), test];
        }
        return [...lines, word];
      }, [""]);
    });
  }

  /**
   * Splits text into word and space tokens. Text wrapped in *stars* is
   * flagged as highlighted.
   * @param {string} text Source text.
   * @return {!Array<{text: string, bold: boolean}>} Tokens.
   */
  function tokenize(text) {
    return text.split("*").flatMap((part, i) =>
      (part.match(/\s+|\S+/g) || []).map((t) => ({
        text: /^\s+$/.test(t) ? " " : t,
        bold: i % 2 === 1,
      })));
  }

  /**
   * Wraps text with *highlighted* runs into lines that fit a width.
   * @param {!CanvasRenderingContext2D} ctx Context.
   * @param {string} text Text to wrap.
   * @param {number} maxWidth Max line width.
   * @param {{normal: string, bold: string}} fonts Fonts per run.
   * @return {!Array<{tokens: !Array<!Object>, width: number}>} Lines.
   */
  function wrapRich(ctx, text, maxWidth, fonts) {
    const measure = ({text: t, bold}) => {
      ctx.font = bold ? fonts.bold : fonts.normal;
      return ctx.measureText(t).width;
    };
    const trim = ({tokens}) => {
      const end = tokens.length -
        [...tokens].reverse().findIndex(({text: t}) => t !== " ");
      const kept = tokens.slice(0, end);
      return {
        tokens: kept,
        width: kept.reduce((sum, tok) => sum + tok.width, 0),
      };
    };
    return text.split("\n").flatMap((para) => {
      const lines = tokenize(para).reduce((acc, raw) => {
        const tok = {...raw, width: measure(raw)};
        const line = acc[acc.length - 1];
        const isSpace = tok.text === " ";
        if (isSpace && !line.tokens.length) {
          return acc;
        }
        const filled = line.tokens.some(({text: t}) => t !== " ");
        if (!isSpace && filled && line.width + tok.width > maxWidth) {
          return [...acc, {tokens: [tok], width: tok.width}];
        }
        const next = {tokens: [...line.tokens, tok],
          width: line.width + tok.width};
        return [...acc.slice(0, -1), next];
      }, [{tokens: [], width: 0}]);
      return lines.map(trim);
    });
  }

  /**
   * Sets letter spacing when the browser supports it on canvas.
   * @param {!CanvasRenderingContext2D} ctx Context.
   * @param {number} px Spacing in pixels.
   */
  function setSpacing(ctx, px) {
    if ("letterSpacing" in ctx) {
      ctx.letterSpacing = `${px}px`;
    }
  }

  /**
   * Measures the text stack at a given scale.
   * @param {!CanvasRenderingContext2D} ctx Context.
   * @param {!Object} state App state.
   * @param {string} key Format key.
   * @param {number} k Size multiplier.
   * @param {number} cw Content width.
   * @param {?HTMLImageElement} logo Loaded logo or null.
   * @return {{blocks: !Array<!Object>, total: number}} Measured blocks.
   */
  function measureStack(ctx, state, key, k, cw, logo) {
    const {sizes} = FORMATS[key];
    const head = `"${state.headingFont}", sans-serif`;
    const bodyF = `"${state.bodyFont}", sans-serif`;
    const eyebrowText = state.eyebrowUpper ?
      state.eyebrow.toUpperCase() : state.eyebrow;
    const showBody = key === "desktop" || state.mobileBody;
    const headW = Number(
        closestWeight(state.headingFont, state.headingWeight));
    const bodyW = Number(closestWeight(state.bodyFont, state.bodyWeight));
    const boldW = bodyW >= 700 ? 800 : 700;
    const specs = [
      {type: "eyebrow", text: eyebrowText, size: sizes.eyebrow * k,
        font: `700 ${sizes.eyebrow * k}px ${bodyF}`, lh: 1.3,
        color: state.eyebrowColor, spacing: 0.14, gap: 0.9,
        family: state.bodyFont, weight: 700},
      {type: "headline", text: state.headline, size: sizes.headline * k,
        font: `${headW} ${sizes.headline * k}px ${head}`, lh: 1.1,
        color: state.headingColor, spacing: 0, gap: 0.45,
        family: state.headingFont, weight: headW},
      {type: "body", text: showBody ? state.body : "",
        size: sizes.body * k, font: `${bodyW} ${sizes.body * k}px ${bodyF}`,
        lh: 1.4, color: state.bodyColor, spacing: 0, gap: 1.4,
        family: state.bodyFont, weight: bodyW, boldWeight: boldW},
    ].filter(({text}) => text.trim());

    const textBlocks = specs.map((spec) => {
      if (spec.type === "body") {
        const fonts = {normal: spec.font,
          bold: `${boldW} ${spec.size}px ${bodyF}`};
        const lines = wrapRich(ctx, spec.text.trim(), cw, fonts);
        return {...spec, fonts, rich: true, lines,
          height: lines.length * spec.size * spec.lh};
      }
      ctx.font = spec.font;
      setSpacing(ctx, spec.size * spec.spacing);
      const lines = wrapText(ctx, spec.text.trim(), cw);
      setSpacing(ctx, 0);
      return {...spec, lines, height: lines.length * spec.size * spec.lh};
    });

    const showLogo = logo && (key === "desktop" || state.mobileLogo);
    const logoBlocks = (() => {
      if (!showLogo) {
        return [];
      }
      const ratio = logo.naturalWidth / logo.naturalHeight || 1;
      const wanted = sizes.logo * k * (state.logoScale / 100);
      const height = Math.min(wanted, cw / ratio);
      return [{type: "logo", size: height, height, width: height * ratio,
        gap: 0.45}];
    })();
    const logoBelow = state.logoPosition === "below";
    const blocks = logoBelow ? [...textBlocks] : [...logoBlocks, ...textBlocks];

    if (state.showButton && state.button.trim()) {
      const size = sizes.button * k;
      const font = `700 ${size}px ${bodyF}`;
      ctx.font = font;
      const tw = ctx.measureText(state.button.trim()).width;
      blocks.push({
        type: "button",
        text: state.button.trim(),
        size,
        font,
        width: Math.min(tw + size * 3.2, cw),
        height: size * 2.7,
        gap: 0,
        family: state.bodyFont,
        weight: 700,
      });
    }

    if (logoBelow && logoBlocks.length) {
      const last = blocks.length - 1;
      if (last >= 0) {
        blocks[last] = {...blocks[last],
          gap: Math.max(blocks[last].gap, 1.2)};
      }
      blocks.push({...logoBlocks[0], gap: 0});
    }

    const gapScale = state.stackGap / 100;
    blocks.forEach((block, i) => {
      blocks[i] = {...block, gap: block.gap * gapScale};
    });

    const total = blocks.reduce((sum, block, i) => {
      const prev = blocks[i - 1];
      return sum + block.height + (prev ? prev.gap * prev.size : 0);
    }, 0);
    return {blocks, total};
  }

  /**
   * Draws a rounded rectangle path.
   * @param {!CanvasRenderingContext2D} ctx Context.
   * @param {{x: number, y: number, w: number, h: number}} box Rect.
   * @param {number} r Corner radius.
   */
  function roundRectPath(ctx, {x, y, w, h}, r) {
    const rr = Math.min(r, h / 2, w / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  /**
   * Returns a shared off-screen context for measuring text.
   * @return {!CanvasRenderingContext2D} Measuring context.
   */
  function getMeasureCtx() {
    if (!measureCtx) {
      measureCtx = document.createElement("canvas").getContext("2d");
    }
    return measureCtx;
  }

  /**
   * Returns a reusable off-screen context for one banner size.
   * @param {string} key Format key.
   * @param {number} width Canvas width.
   * @param {number} height Canvas height.
   * @return {!CanvasRenderingContext2D} Scratch context.
   */
  function getScratch(key, width, height) {
    if (!scratchCtxs.has(key)) {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      scratchCtxs.set(key, canvas.getContext("2d"));
    }
    return scratchCtxs.get(key);
  }

  /**
   * Makes a draw target that sends every layer to one canvas.
   * @param {!HTMLCanvasElement} canvas Target canvas.
   * @return {{get: function(string): !CanvasRenderingContext2D}} Target.
   */
  function singleTarget(canvas) {
    const ctx = canvas.getContext("2d");
    return {get: () => ctx};
  }

  /**
   * Makes a draw target that gives each named layer its own canvas.
   * Layers are listed bottom to top in the order first drawn.
   * @param {number} width Canvas width.
   * @param {number} height Canvas height.
   * @return {{get: function(string): !CanvasRenderingContext2D,
   *     list: !Array<{name: string, canvas: !HTMLCanvasElement}>}} Target.
   */
  function layerTarget(width, height) {
    const list = [];
    const texts = new Map();
    const text = (name, spec) => texts.set(name, spec);
    const get = (name) => {
      const found = list.find((layer) => layer.name === name);
      if (found) {
        return found.canvas.getContext("2d");
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      list.push({name, canvas});
      return canvas.getContext("2d");
    };
    return {get, list, text, texts};
  }

  /**
   * Builds a Photoshop PostScript font name from a family and weight.
   * @param {string} family Font family.
   * @param {number} weight CSS font weight.
   * @return {string} PostScript name, such as "Lora-Bold".
   */
  function psFontName(family, weight) {
    const base = family.replace(/\s+/g, "");
    const used = closestWeight(family, String(weight));
    return `${base}-${WEIGHT_NAMES[used] || "Regular"}`;
  }

  /**
   * Converts a hex color to an RGB object for Photoshop.
   * @param {string} hex Color such as "#1f3a5f".
   * @return {{r: number, g: number, b: number}} Channels 0 to 255.
   */
  function hexToRgb(hex) {
    const value = parseInt(hex.replace("#", ""), 16) || 0;
    return {r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255};
  }

  /**
   * Builds the ag-psd text data for one recorded text layer.
   * @param {!Object} spec Recorded text spec from drawText.
   * @return {!Object} ag-psd text object.
   */
  function psdText(spec) {
    const {text, runs, size, family, weight, color, tracking, leading,
      align, box, point} = spec;
    const style = {
      font: {name: psFontName(family, weight)},
      fontSize: size,
      fillColor: hexToRgb(color),
      tracking: Math.round(tracking * 1000),
      autoLeading: false,
      leading,
    };
    const boldStyle = {
      ...style,
      font: {name: psFontName(family, spec.boldWeight || 700)},
      fillColor: hexToRgb(spec.highlight || color),
    };
    const styleRuns = runs ? runs
        .filter(({length}) => length > 0)
        .map(({length, bold}) => ({
          length,
          style: bold ? boldStyle : style,
        })) : undefined;
    const shared = {text, style, styleRuns, antiAlias: "smooth",
      paragraphStyle: {justification: align}};
    if (point) {
      return {...shared, transform: [1, 0, 0, 1, point.x, point.y],
        left: -box.w / 2, top: -size, right: box.w / 2, bottom: size * 0.3};
    }
    return {...shared, shapeType: "box", boxBounds: [0, 0, box.w, box.h],
      transform: [1, 0, 0, 1, box.x, box.y],
      left: 0, top: 0, right: box.w, bottom: box.h};
  }

  /**
   * Builds a Photoshop drop shadow matching the text shadow setting.
   * @param {number} amount Text shadow strength, 0 to 100.
   * @param {number} size Font size in pixels.
   * @return {!Object} ag-psd effects object.
   */
  function psdShadow(amount, size) {
    const strength = amount / 100;
    return {dropShadow: [{
      enabled: true,
      blendMode: "multiply",
      color: {r: 0, g: 0, b: 0},
      opacity: 0.35 + strength * 0.5,
      angle: 90,
      useGlobalLight: false,
      distance: {units: "Pixels",
        value: Math.round(size * 0.04 * (0.5 + strength))},
      choke: {units: "Pixels", value: 0},
      size: {units: "Pixels",
        value: Math.round(size * (0.15 + strength * 0.45))},
    }]};
  }

  /**
   * Draws one wrapped line made of normal and highlighted runs.
   * @param {!CanvasRenderingContext2D} ctx Context.
   * @param {{tokens: !Array<!Object>, width: number}} line Line data.
   * @param {{x: number, y: number, align: string}} pos Anchor and align.
   * @param {!Object} block Body block with fonts and color.
   * @param {!Object} state App state.
   */
  function drawRichLine(ctx, line, {x, y, align}, block, state) {
    const offsets = {left: 0, center: line.width / 2, right: line.width};
    const startX = x - (offsets[align] ?? 0);
    ctx.textAlign = "left";
    line.tokens.reduce((cx, tok) => {
      ctx.font = tok.bold ? block.fonts.bold : block.fonts.normal;
      ctx.fillStyle = tok.bold ? state.highlightColor : block.color;
      ctx.fillText(tok.text, cx, y);
      return cx + tok.width;
    }, startX);
    ctx.textAlign = align;
  }

  /**
   * Paints every visible pixel of a logo white, keeping its transparency.
   * @param {!HTMLImageElement} logo Loaded logo.
   * @param {number} width Draw width.
   * @param {number} height Draw height.
   * @return {!HTMLCanvasElement} White copy of the logo.
   */
  function whiteLogo(logo, width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(Math.ceil(width), 1);
    canvas.height = Math.max(Math.ceil(height), 1);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(logo, 0, 0, canvas.width, canvas.height);
    try {
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const {data} = pixels;
      for (let i = 0; i < data.length; i += 4) {
        data[i] = 255;
        data[i + 1] = 255;
        data[i + 2] = 255;
        data[i + 3] = Math.min(255, data[i + 3] * 1.6);
      }
      ctx.putImageData(pixels, 0, 0);
    } catch (err) {
      ctx.globalCompositeOperation = "source-in";
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    return canvas;
  }

  /**
   * Draws the text stack inside the text region.
   * @param {{get: function(string): !CanvasRenderingContext2D}} target
   *     Draw target.
   * @param {!Object} state App state.
   * @param {string} key Format key.
   * @param {{x: number, y: number, w: number, h: number}} rect Region.
   * @param {?HTMLImageElement} logo Loaded logo or null.
   * @return {boolean} True when the text overflows the region.
   */
  function drawText(target, state, key, rect, logo) {
    const {padX, padY, maxText} = FORMATS[key];
    const cw = Math.max(Math.min(maxText, rect.w - padX * 2), 80);
    const room = rect.h - padY * 2;
    const base = state.textScale / 100;
    const stack = measureStack(getMeasureCtx(), state, key, base, cw, logo);
    const fits = stack.total <= room;

    const {align} = state;
    const boxLeft = (() => {
      switch (align) {
        case "center":
          return rect.x + (rect.w - cw) / 2;
        case "right":
          return rect.x + rect.w - padX - cw;
        default:
          return rect.x + padX;
      }
    })();
    const anchors = {left: boxLeft, center: boxLeft + cw / 2,
      right: boxLeft + cw};
    const anchorX = anchors[align] ?? boxLeft;

    const startY = rect.y + (rect.h - stack.total) / 2;
    const layerNames = {logo: "Logo", eyebrow: "Eyebrow",
      headline: "Headline", body: "Body", button: "Button"};
    const note = target.text || (() => {});
    const textBox = (block, y) => {
      const pad = block.size * 0.6;
      const shifts = {left: 0, center: pad / 2, right: pad};
      const lineH = block.size * block.lh;
      return {
        x: boxLeft - (shifts[align] ?? 0),
        y: y + lineH / 2 - block.size * 0.6,
        w: cw + pad,
        h: block.height + block.size * 2,
      };
    };
    const plainRuns = (raw) => {
      const parts = raw.split("*");
      return {
        text: parts.join(""),
        runs: parts.map((part, i) => ({length: part.length,
          bold: i % 2 === 1})),
      };
    };
    stack.blocks.reduce((y, block) => {
      const ctx = target.get(layerNames[block.type] || "Text");
      if (block.type === "logo") {
        const logoAlign = state.logoAlign === "text" ?
          align : state.logoAlign;
        const lefts = {left: boxLeft,
          center: boxLeft + (cw - block.width) / 2,
          right: boxLeft + cw - block.width};
        const lx = lefts[logoAlign] ?? boxLeft;
        const source = state.logoWhite ?
          whiteLogo(logo, block.width, block.height) : logo;
        ctx.drawImage(source, lx, y, block.width, block.height);
      } else if (block.type === "button") {
        const lefts = {left: boxLeft, center: anchorX - block.width / 2,
          right: anchorX - block.width};
        const bx = lefts[align] ?? boxLeft;
        const radii = {square: 0, rounded: block.size * 0.4,
          pill: block.height / 2};
        const box = {x: bx, y, w: block.width, h: block.height};
        roundRectPath(ctx, box, radii[state.btnShape] || 0);
        ctx.fillStyle = state.btnBg;
        ctx.fill();
        const tctx = target.get("Button text");
        tctx.font = block.font;
        tctx.fillStyle = state.btnText;
        tctx.textAlign = "center";
        tctx.textBaseline = "middle";
        tctx.fillText(block.text, bx + block.width / 2,
            y + block.height / 2, block.width - block.size);
        note("Button text", {
          text: block.text, size: block.size, family: block.family,
          weight: block.weight, color: state.btnText, tracking: 0,
          leading: block.size * 1.2, align: "center", box,
          point: {x: bx + block.width / 2,
            y: y + block.height / 2 + block.size * 0.35},
        });
      } else {
        ctx.save();
        ctx.font = block.font;
        ctx.fillStyle = block.color;
        ctx.textAlign = align;
        ctx.textBaseline = "middle";
        if (state.textShadow > 0 && !target.text) {
          const strength = state.textShadow / 100;
          ctx.shadowColor = `rgba(0, 0, 0, ${0.35 + strength * 0.5})`;
          ctx.shadowBlur = block.size * (0.15 + strength * 0.45);
          ctx.shadowOffsetY = block.size * 0.04 * (0.5 + strength);
        }
        setSpacing(ctx, block.size * block.spacing);
        const lineH = block.size * block.lh;
        block.lines.forEach((line, i) => {
          const ly = y + lineH * i + lineH / 2;
          if (block.rich) {
            drawRichLine(ctx, line, {x: anchorX, y: ly, align},
                block, state);
          } else {
            ctx.fillText(line, anchorX, ly);
          }
        });
        setSpacing(ctx, 0);
        ctx.restore();
        const {text, runs} = block.rich ?
          plainRuns(block.text.trim()) : {text: block.text.trim()};
        note(layerNames[block.type], {
          text, runs, size: block.size, family: block.family,
          weight: block.weight, color: block.color,
          highlight: state.highlightColor, boldWeight: block.boldWeight,
          tracking: block.spacing,
          leading: lineH, align, box: textBox(block, y),
          shadow: state.textShadow,
        });
      }
      return y + block.height + block.gap * block.size;
    }, startY);

    return !fits;
  }

  /**
   * Builds the background fill: a solid color or a linear gradient.
   * @param {!CanvasRenderingContext2D} ctx Context.
   * @param {!Object} state App state.
   * @param {number} w Canvas width.
   * @param {number} h Canvas height.
   * @return {string|!CanvasGradient} Fill style.
   */
  function getBackground(ctx, state, w, h) {
    if (!state.bgGradient) {
      return state.bgColor;
    }
    const rad = ((state.bgAngle - 90) * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
    const cx = w / 2;
    const cy = h / 2;
    const grad = ctx.createLinearGradient(cx - dx * half, cy - dy * half,
        cx + dx * half, cy + dy * half);
    grad.addColorStop(0, state.bgColor);
    grad.addColorStop(1, state.bgColor2);
    return grad;
  }

  /**
   * Makes a seeded random number generator so patterns stay stable.
   * @param {number} start Seed value.
   * @return {function(): number} Returns numbers from 0 to 1.
   */
  function makeRandom(start) {
    const seed = {value: start};
    return () => {
      seed.value = (seed.value * 16807) % 2147483647;
      return seed.value / 2147483647;
    };
  }

  /**
   * Cuts a shape out of what is already drawn (used for details).
   * @param {!CanvasRenderingContext2D} ctx Context.
   * @param {function(): void} trace Builds and fills or strokes the cut.
   */
  function cutOut(ctx, trace) {
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    trace();
    ctx.restore();
  }

  /**
   * Fills a heart with its tip at (0, 0.7s) and lobes near the top.
   * @param {!CanvasRenderingContext2D} ctx Context.
   * @param {number} s Motif size.
   */
  function fillHeart(ctx, s) {
    ctx.beginPath();
    ctx.moveTo(0, s * 0.7);
    ctx.bezierCurveTo(-s * 1.2, -s * 0.1, -s * 0.6, -s, 0, -s * 0.4);
    ctx.bezierCurveTo(s * 0.6, -s, s * 1.2, -s * 0.1, 0, s * 0.7);
    ctx.fill();
  }

  /**
   * Draws one holiday motif centered on (0, 0).
   * @param {!CanvasRenderingContext2D} ctx Context.
   * @param {string} type Motif id.
   * @param {number} s Motif size (about its radius).
   * @param {function(): number} rand Seeded random source.
   */
  function drawMotif(ctx, type, s, rand) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    switch (type) {
      case "snowflakes":
        ctx.lineWidth = Math.max(1, s * 0.09);
        Array.from({length: 6}).forEach(() => {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -s);
          ctx.moveTo(0, -s * 0.55);
          ctx.lineTo(-s * 0.25, -s * 0.8);
          ctx.moveTo(0, -s * 0.55);
          ctx.lineTo(s * 0.25, -s * 0.8);
          ctx.stroke();
          ctx.rotate(Math.PI / 3);
        });
        break;
      case "stars":
        ctx.beginPath();
        Array.from({length: 10}).forEach((_, i) => {
          const r = i % 2 ? s * 0.42 : s;
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        });
        ctx.closePath();
        ctx.fill();
        break;
      case "hearts":
        fillHeart(ctx, s * 0.85);
        break;
      case "confetti":
        if (rand() > 0.5) {
          ctx.fillRect(-s * 0.4, -s * 0.13, s * 0.8, s * 0.26);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, s * 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case "leaves":
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(s * 0.75, 0, 0, s * 0.8);
        ctx.quadraticCurveTo(-s * 0.75, 0, 0, -s);
        ctx.fill();
        cutOut(ctx, () => {
          ctx.lineWidth = Math.max(1, s * 0.07);
          ctx.beginPath();
          ctx.moveTo(0, -s * 0.75);
          ctx.lineTo(0, s * 0.7);
          ctx.stroke();
        });
        ctx.lineWidth = Math.max(1, s * 0.08);
        ctx.beginPath();
        ctx.moveTo(0, s * 0.8);
        ctx.lineTo(0, s * 1.15);
        ctx.stroke();
        break;
      case "shamrocks":
        [0, 120, 240].forEach((deg) => {
          ctx.save();
          ctx.rotate((deg * Math.PI) / 180);
          ctx.translate(0, -s * 0.42);
          fillHeart(ctx, s * 0.55);
          ctx.restore();
        });
        ctx.lineWidth = Math.max(1, s * 0.1);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(s * 0.1, s * 0.6, s * 0.4, s);
        ctx.stroke();
        break;
      case "ornaments":
        ctx.beginPath();
        ctx.arc(0, s * 0.15, s * 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-s * 0.18, -s * 0.6, s * 0.36, s * 0.16);
        ctx.lineWidth = Math.max(1, s * 0.07);
        ctx.beginPath();
        ctx.arc(0, -s * 0.72, s * 0.12, 0, Math.PI * 2);
        ctx.stroke();
        cutOut(ctx, () => {
          ctx.beginPath();
          ctx.arc(-s * 0.22, -s * 0.05, s * 0.1, 0, Math.PI * 2);
          ctx.fill();
        });
        break;
      case "eggs":
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 0.45, s * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
        cutOut(ctx, () => {
          ctx.lineWidth = Math.max(1, s * 0.08);
          ctx.beginPath();
          Array.from({length: 7}).forEach((_, i) => {
            const x = -s * 0.5 + (i * s) / 6;
            const y = i % 2 ? -s * 0.02 : s * 0.12;
            ctx.lineTo(x, y);
          });
          ctx.stroke();
        });
        break;
      case "pumpkins":
        [[-0.26, 0.3], [0.26, 0.3], [0, 0.36]].forEach(([dx, rx]) => {
          ctx.beginPath();
          ctx.ellipse(dx * s, s * 0.1, rx * s, s * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
        });
        cutOut(ctx, () => {
          ctx.lineWidth = Math.max(1, s * 0.05);
          [-0.14, 0.14].forEach((dx) => {
            ctx.beginPath();
            ctx.moveTo(dx * s, -s * 0.22);
            ctx.quadraticCurveTo(dx * s * 1.4, s * 0.1, dx * s, s * 0.42);
            ctx.stroke();
          });
        });
        ctx.lineWidth = Math.max(1, s * 0.12);
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.3);
        ctx.quadraticCurveTo(s * 0.05, -s * 0.5, s * 0.18, -s * 0.58);
        ctx.stroke();
        break;
      default:
        break;
    }
  }

  /**
   * Scatters holiday motifs over the canvas on a jittered grid.
   * @param {!CanvasRenderingContext2D} ctx Context.
   * @param {string} type Motif id.
   * @param {number} w Width.
   * @param {number} h Height.
   * @param {number} sp Pattern spacing.
   */
  function scatterMotifs(ctx, type, w, h, sp) {
    const rand = makeRandom(9001);
    const cell = sp * 1.5;
    const rows = Array.from({length: Math.ceil(h / cell) + 2}, (_, i) => i);
    const cols = Array.from({length: Math.ceil(w / cell) + 2}, (_, i) => i);
    const tilt = type === "snowflakes" || type === "confetti" ? 1 : 0.35;
    rows.forEach((r) => cols.forEach((c) => {
      const x = c * cell + (r % 2 ? cell / 2 : 0) +
        (rand() - 0.5) * cell * 0.35;
      const y = r * cell + (rand() - 0.5) * cell * 0.35;
      const size = sp * 0.42 * (0.75 + rand() * 0.4);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((rand() - 0.5) * Math.PI * tilt);
      drawMotif(ctx, type, size, rand);
      ctx.restore();
    }));
  }

  /**
   * Draws a pattern on its own scratch canvas so shapes can cut each
   * other, then returns that canvas.
   * @param {string} type Pattern id.
   * @param {number} w Width.
   * @param {number} h Height.
   * @param {number} sp Spacing between pattern cells.
   * @param {string} color Pattern color.
   * @return {!HTMLCanvasElement} The pattern canvas.
   */
  function renderPattern(type, w, h, sp, color) {
    const ctx = getScratch(`pattern-${w}x${h}`, w, h);
    ctx.clearRect(0, 0, w, h);
    drawPattern(ctx, type, w, h, sp, color);
    return ctx.canvas;
  }

  /**
   * Draws a repeating pattern across the whole context.
   * @param {!CanvasRenderingContext2D} ctx Context.
   * @param {string} type Pattern id.
   * @param {number} w Width.
   * @param {number} h Height.
   * @param {number} sp Spacing between pattern cells.
   * @param {string} color Pattern color.
   */
  function drawPattern(ctx, type, w, h, sp, color) {
    const cols = Array.from({length: Math.ceil(w / sp) + 2}, (_, i) => i);
    const rows = Array.from({length: Math.ceil(h / sp) + 2}, (_, i) => i);
    const eachCell = (fn) => rows.forEach((r) => cols.forEach((c) => {
      fn(c * sp, r * sp, r);
    }));
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineCap = "round";
    switch (type) {
      case "pinstripe": {
        const gap = sp * 0.32;
        ctx.lineWidth = Math.max(1, sp * 0.03);
        const count = Math.ceil((w + h) / gap) + 4;
        Array.from({length: count}, (_, i) => i * gap).forEach((x) => {
          ctx.beginPath();
          ctx.moveTo(x, -sp);
          ctx.lineTo(x - h - sp, h + sp);
          ctx.stroke();
        });
        break;
      }
      case "glow": {
        const rand = makeRandom(4242);
        const count = Math.max(6, Math.round((w * h) / (sp * sp * 7)));
        Array.from({length: count}).forEach(() => {
          const x = rand() * w;
          const y = rand() * h;
          const r = sp * (0.6 + rand() * 2.6);
          const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
          glow.addColorStop(0, hexToRgba(color, 0.55 + rand() * 0.45));
          glow.addColorStop(1, hexToRgba(color, 0));
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        });
        break;
      }
      case "fans": {
        const radius = sp * 0.9;
        const fanRows = Array.from(
            {length: Math.ceil(h / (radius / 2)) + 3}, (_, i) => i - 1);
        const fanCols = Array.from(
            {length: Math.ceil(w / (radius * 2)) + 3}, (_, i) => i - 1);
        ctx.lineWidth = Math.max(1, sp * 0.035);
        fanRows.forEach((r) => {
          const cy = r * (radius / 2);
          const shift = r % 2 ? radius : 0;
          fanCols.forEach((c) => {
            const cx = c * radius * 2 + shift;
            ctx.save();
            ctx.globalCompositeOperation = "destination-out";
            ctx.beginPath();
            ctx.arc(cx, cy, radius, Math.PI, Math.PI * 2);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
            [1, 0.68, 0.36].forEach((k) => {
              ctx.beginPath();
              ctx.arc(cx, cy, radius * k, Math.PI, Math.PI * 2);
              ctx.stroke();
            });
          });
        });
        break;
      }
      case "waves": {
        ctx.lineWidth = Math.max(1, sp * 0.05);
        const step = sp * 0.42;
        const xs = Array.from({length: Math.ceil(w / 6) + 2}, (_, i) => i * 6);
        const waveRows = Array.from(
            {length: Math.ceil(h / step) + 3}, (_, i) => i - 1);
        waveRows.forEach((r) => {
          const y0 = r * step;
          ctx.beginPath();
          xs.forEach((x, i) => {
            const y = y0 + Math.sin((x / sp) * Math.PI * 0.8) * sp * 0.16;
            if (i === 0) {
              ctx.moveTo(x, y);
            } else {
              ctx.lineTo(x, y);
            }
          });
          ctx.stroke();
        });
        break;
      }
      case "rings": {
        ctx.lineWidth = Math.max(1, sp * 0.06);
        const max = Math.hypot(w, h) * 1.1;
        const count = Math.ceil(max / (sp * 0.6));
        Array.from({length: count}, (_, i) => (i + 1) * sp * 0.6)
            .forEach((r) => {
              ctx.beginPath();
              ctx.arc(w, h / 2, r, 0, Math.PI * 2);
              ctx.stroke();
            });
        break;
      }
      case "diamonds":
        ctx.lineWidth = Math.max(1, sp * 0.03);
        eachCell((x, y) => {
          const half = sp / 2;
          ctx.beginPath();
          ctx.moveTo(x, y - half);
          ctx.lineTo(x + half, y);
          ctx.lineTo(x, y + half);
          ctx.lineTo(x - half, y);
          ctx.closePath();
          ctx.stroke();
        });
        break;
      case "noise": {
        const count = Math.round((w * h) / (sp * sp) * 40);
        const rand = makeRandom(12345);
        const dot = Math.max(1, sp * 0.03);
        Array.from({length: count}).forEach(() => {
          ctx.fillRect(rand() * w, rand() * h, dot, dot);
        });
        break;
      }
      case "candycane": {
        const gap = sp * 0.9;
        const count = Math.ceil((w + h) / gap) + 4;
        Array.from({length: count}, (_, i) => i * gap).forEach((x) => {
          ctx.lineWidth = sp * 0.28;
          ctx.beginPath();
          ctx.moveTo(x, -sp);
          ctx.lineTo(x - h - sp, h + sp);
          ctx.stroke();
          ctx.lineWidth = Math.max(1, sp * 0.06);
          ctx.beginPath();
          ctx.moveTo(x + gap / 2, -sp);
          ctx.lineTo(x + gap / 2 - h - sp, h + sp);
          ctx.stroke();
        });
        break;
      }
      case "snowflakes":
      case "stars":
      case "hearts":
      case "confetti":
      case "leaves":
      case "shamrocks":
      case "ornaments":
      case "eggs":
      case "pumpkins":
        scatterMotifs(ctx, type, w, h, sp);
        break;
      default:
        eachCell((x, y, r) => {
          const px = x + (r % 2 ? sp / 2 : 0);
          const t = Math.min(Math.max(px / w, 0), 1);
          ctx.beginPath();
          ctx.arc(px, y, sp * (0.04 + t * 0.3), 0, Math.PI * 2);
          ctx.fill();
        });
    }
    ctx.restore();
  }

  /**
   * Draws the text side background: color, pattern or image.
   * @param {{get: function(string): !CanvasRenderingContext2D}} target
   *     Draw target.
   * @param {!Object} state App state.
   * @param {{width: number, height: number}} fmt Banner size.
   * @param {?HTMLImageElement} bgImage Background image or null.
   */
  function drawTextSideBackground(target, state, {width, height}, bgImage) {
    const useImage = state.bgType === "image" && bgImage;
    if (useImage) {
      const photo = target.get("Background image");
      photo.clearRect(0, 0, width, height);
      drawCover(photo, bgImage, {x: 0, y: 0, w: width, h: height},
          {focusX: 50, focusY: 50, zoom: 100});
      const tint = target.get("Background color");
      tint.save();
      tint.globalAlpha = state.bgImageOverlay / 100;
      tint.fillStyle = getBackground(tint, state, width, height);
      tint.fillRect(0, 0, width, height);
      tint.restore();
      return;
    }

    const bg = target.get("Background");
    bg.clearRect(0, 0, width, height);
    bg.fillStyle = getBackground(bg, state, width, height);
    bg.fillRect(0, 0, width, height);

    if (state.bgType === "pattern") {
      const pat = target.get("Pattern");
      pat.save();
      pat.globalAlpha = state.patternOpacity / 100;
      pat.drawImage(renderPattern(state.pattern, width, height,
          48 * (state.patternScale / 100), state.patternColor), 0, 0);
      pat.restore();
    }
  }

  /**
   * Draws a small pattern thumbnail for the pattern picker.
   * @param {!HTMLCanvasElement} canvas Thumbnail canvas.
   * @param {string} type Pattern id.
   * @param {!Object} state App state.
   */
  function drawPatternThumb(canvas, type, state) {
    const ctx = canvas.getContext("2d");
    const {width, height} = canvas;
    ctx.fillStyle = getBackground(ctx, state, width, height);
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.globalAlpha = Math.max(state.patternOpacity / 100, 0.6);
    const isMotif = HOLIDAY_PATTERNS.some(({id}) => id === type) &&
      type !== "candycane";
    const sp = isMotif ? 22 : 16;
    ctx.drawImage(
        renderPattern(type, width, height, sp, state.patternColor), 0, 0);
    ctx.restore();
  }

  /**
   * Converts a hex color to rgba().
   * @param {string} hex Color such as "#1f3a5f".
   * @param {number} alpha Opacity from 0 to 1.
   * @return {string} The rgba() string.
   */
  function hexToRgba(hex, alpha) {
    const value = parseInt(hex.replace("#", ""), 16) || 0;
    const r = (value >> 16) & 255;
    const g = (value >> 8) & 255;
    const b = value & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  /**
   * Renders a banner with the image full bleed and text over it.
   * @param {{get: function(string): !CanvasRenderingContext2D}} target
   *     Draw target.
   * @param {string} key Format key.
   * @param {!Object} state App state.
   * @param {{image: ?HTMLImageElement, logo: ?HTMLImageElement}} assets
   *     Loaded image and logo.
   * @return {boolean} True when text overflows.
   */
  function drawFullBanner(target, key, state, {image: img, logo}) {
    const {width, height, axis} = FORMATS[key];
    const side = state[key];
    const full = {x: 0, y: 0, w: width, h: height};
    const isX = axis === "x";
    const main = isX ? width : height;
    const textAtStart = state.fullText === "start";
    const textLen = (side.split / 100) * main;
    const m0 = textAtStart ? 0 : main - textLen;
    const centered = state.fullText === "center";
    const textRect = (() => {
      if (centered) {
        return full;
      }
      return isX ?
        {x: m0, y: 0, w: textLen, h: height} :
        {x: 0, y: m0, w: width, h: textLen};
    })();

    const imageCtx = target.get("Image");
    imageCtx.clearRect(0, 0, width, height);
    if (img) {
      drawCover(imageCtx, img, full, side);
    } else {
      drawPlaceholder(imageCtx, full);
    }

    const textState = centered ? {...state, align: "center"} : state;
    if (state.overlayStyle === "none") {
      return drawText(target, textState, key, textRect, logo);
    }
    const ctx = target.get("Overlay");
    const alpha = state.overlayOpacity / 100;
    const solid = hexToRgba(state.overlayColor, alpha);
    if (state.overlayStyle === "solid") {
      ctx.fillStyle = solid;
    } else if (centered) {
      const radius = Math.hypot(width, height) / 2;
      const grad = ctx.createRadialGradient(width / 2, height / 2, 0,
          width / 2, height / 2, radius);
      grad.addColorStop(0, solid);
      grad.addColorStop(0.45, solid);
      grad.addColorStop(1, hexToRgba(state.overlayColor, alpha * 0.15));
      ctx.fillStyle = grad;
    } else {
      const edge = textAtStart ? 0 : main;
      const far = textAtStart ? main : 0;
      const grad = isX ?
        ctx.createLinearGradient(edge, 0, far, 0) :
        ctx.createLinearGradient(0, edge, 0, far);
      const hold = textLen / main;
      grad.addColorStop(0, solid);
      grad.addColorStop(Math.min(hold * 0.7, 1), solid);
      grad.addColorStop(Math.min(hold + 0.2, 1),
          hexToRgba(state.overlayColor, 0));
      ctx.fillStyle = grad;
    }
    ctx.fillRect(0, 0, width, height);

    return drawText(target, textState, key, textRect, logo);
  }

  /**
   * Renders one banner to a draw target.
   * @param {{get: function(string): !CanvasRenderingContext2D}} target
   *     Draw target (one canvas, or one canvas per layer).
   * @param {string} key Format key.
   * @param {!Object} state App state.
   * @param {{image: ?HTMLImageElement, logo: ?HTMLImageElement,
   *     bgImage: ?HTMLImageElement}} assets Loaded images.
   * @return {boolean} True when text overflows.
   */
  function drawBanner(target, key, state, {image: img, logo, bgImage}) {
    if (state.layout === "full") {
      return drawFullBanner(target, key, state, {image: img, logo});
    }
    const fmt = FORMATS[key];
    const side = state[key];
    const layout = computeLayout(fmt, side, state.shape, state.angle);
    const {toXY, poly, points, imageRect, textRect, blend, isX} = layout;

    drawTextSideBackground(target, state, fmt, bgImage);

    const temp = getScratch(key, fmt.width, fmt.height);
    temp.clearRect(0, 0, fmt.width, fmt.height);
    temp.save();
    tracePath(temp, poly.map(toXY));
    temp.closePath();
    temp.clip();
    if (img) {
      drawCover(temp, img, imageRect, side);
    } else {
      drawPlaceholder(temp, imageRect);
    }
    temp.restore();

    if (blend) {
      const {from, to} = blend;
      const mask = isX ?
        temp.createLinearGradient(from, 0, to, 0) :
        temp.createLinearGradient(0, from, 0, to);
      mask.addColorStop(0, "rgba(0, 0, 0, 1)");
      mask.addColorStop(1, "rgba(0, 0, 0, 0)");
      temp.save();
      temp.globalCompositeOperation = "destination-in";
      temp.fillStyle = mask;
      temp.fillRect(0, 0, fmt.width, fmt.height);
      temp.restore();
    }

    target.get("Image").drawImage(temp.canvas, 0, 0);

    if (state.accentWidth > 0 && !blend) {
      const line = target.get("Accent line");
      line.save();
      tracePath(line, points.map(toXY));
      line.lineWidth = state.accentWidth;
      line.lineJoin = "round";
      line.lineCap = "square";
      line.strokeStyle = state.accentColor;
      line.stroke();
      line.restore();
    }

    return drawText(target, state, key, textRect, logo);
  }

  /**
   * Loads the ag-psd library on first use.
   * @return {!Promise<!Object>} The agPsd global.
   */
  function loadPsdLibrary() {
    if (window.agPsd) {
      return Promise.resolve(window.agPsd);
    }
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = PSD_LIB_URL;
      script.addEventListener("load", () => resolve(window.agPsd),
          {once: true});
      script.addEventListener("error", reject, {once: true});
      document.head.append(script);
    });
  }

  /**
   * Draws a small shape thumbnail for the divider picker.
   * @param {!HTMLCanvasElement} canvas Thumbnail canvas.
   * @param {string} shape Shape id.
   * @param {!Object} state App state.
   */
  function drawShapeThumb(canvas, shape, state) {
    const ctx = canvas.getContext("2d");
    const dims = {width: canvas.width, height: canvas.height, axis: "x",
      slope: 1};
    const side = {imageSide: state.desktop.imageSide, split: 50};
    const angle = Math.max(state.angle, 12);
    const {toXY, poly, blend} = computeLayout(dims, side, shape, angle);
    ctx.fillStyle = getBackground(ctx, state, dims.width, dims.height);
    ctx.fillRect(0, 0, dims.width, dims.height);
    tracePath(ctx, poly.map(toXY));
    ctx.closePath();
    if (blend) {
      const grad = ctx.createLinearGradient(blend.from, 0, blend.to, 0);
      grad.addColorStop(0, "rgba(185, 195, 207, 1)");
      grad.addColorStop(1, "rgba(185, 195, 207, 0)");
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = "#b9c3cf";
    }
    ctx.fill();
  }

  /**
   * Turns text into a file-name slug.
   * @param {string} text Source text.
   * @return {string} Slug.
   */
  function slugify(text) {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "").slice(0, 40);
  }

  /**
   * Loads an image element from a source.
   * @param {string} src Image URL or data URL.
   * @param {boolean} remote True to request CORS access.
   * @return {!Promise<!HTMLImageElement>} Loaded image.
   */
  function loadImage(src, remote) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      if (remote) {
        img.crossOrigin = "anonymous";
      }
      img.addEventListener("load", () => resolve(img), {once: true});
      img.addEventListener("error", reject, {once: true});
      img.src = src;
    });
  }

  /**
   * Adds an ImageKit width transform to a library URL.
   * @param {string} url ImageKit file URL.
   * @param {number} width Target width in pixels.
   * @return {string} URL with the transform.
   */
  function ikUrl(url, width) {
    const joiner = url.includes("?") ? "&" : "?";
    return `${url}${joiner}tr=w-${width}`;
  }

  /**
   * Merges the files of several folders, dropping repeated URLs.
   * @param {!Array<{files: !Array<{url: string}>}>} folders Folders.
   * @return {!Array<{name: string, url: string}>} Unique files.
   */
  function mergeFiles(folders) {
    return [...new Map(folders.flatMap(({files}) => files)
        .map((file) => [file.url, file])).values()];
  }

  /**
   * Reads the ImageKit folder list Design Studio generates and groups it
   * the way Design Studio's picker does, with a Logos group added.
   * @return {!Array<{group: string, name: string, path: string,
   *     files: !Array<{name: string, url: string}>}>} Grouped folders.
   */
  function readImageLibrary() {
    const data = window.DESIGN_STUDIO_IMAGES;
    const raw = data && Array.isArray(data.folders) ? data.folders : [];
    const sources = raw
        .filter((folder) => folder && typeof folder.path === "string" &&
          Array.isArray(folder.files) &&
          !EXCLUDED_FOLDERS.test(folder.path))
        .map(({path, files}) => ({
          path,
          files: files.filter((file) => file &&
            typeof file.name === "string" &&
            typeof file.url === "string" &&
            file.url.startsWith(IK_HOST)),
        }))
        .filter(({files}) => files.length);
    const used = new Set();

    const logoPool = sources.filter(({path}) => /logo/i.test(path));
    const logos = LOGO_CATEGORIES.map(({name, match}) => {
      const matches = logoPool.filter((folder) =>
        !used.has(folder) && match.test(folder.path));
      matches.forEach((folder) => used.add(folder));
      return {group: "Logos", name, path: `Logos: ${name}`,
        files: mergeFiles(matches)};
    });

    const photoPool = sources.filter(({path}) =>
      !/brand|logo/i.test(path) || /\/ci\/logos$/i.test(path));
    const categories = IMAGE_CATEGORIES.map(({group, name, match}) => {
      const matches = photoPool.filter(({path}) => match.test(path));
      matches.forEach((folder) => used.add(folder));
      return {group, name, path: `${group}: ${name}`,
        files: mergeFiles(matches)};
    });

    const brandMap = sources
        .filter((folder) => BRAND_FOLDER.test(folder.path))
        .reduce((map, folder) => {
          used.add(folder);
          const name = brandName(folder.path.match(BRAND_FOLDER)[1]);
          return map.set(name, [...(map.get(name) || []), folder]);
        }, new Map());
    const brands = [...brandMap]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, matches]) => ({group: "Brands", name,
          path: `Brands: ${name}`, files: mergeFiles(matches)}));

    const others = sources
        .filter((folder) => !used.has(folder))
        .map((folder) => ({
          ...folder,
          group: "Other folders",
          name: folder.path.replace(/^\//, ""),
        }));

    return [...categories, ...brands, ...logos, ...others]
        .filter(({files}) => files.length);
  }

  /**
   * Starts the tool.
   */
  function initializeApp() {
    const state = loadState();
    const panel = document.getElementById("panel");
    const stage = document.getElementById("stage");
    const status = document.getElementById("status");
    const shapeList = document.getElementById("shape-list");
    const urlInput = document.getElementById("ctl-url");
    const angleInput = document.getElementById("ctl-angle");
    const dividerGroup = document.getElementById("group-divider");
    const overlayGroup = document.getElementById("group-overlay");
    const textBgGroup = document.getElementById("group-textbg");
    const gradientGroup = document.getElementById("group-gradient");
    const canvases = {
      desktop: document.getElementById("canvas-desktop"),
      mobile: document.getElementById("canvas-mobile"),
    };
    const warnings = {
      desktop: document.getElementById("warn-desktop"),
      mobile: document.getElementById("warn-mobile"),
    };
    const loadedFonts = new Set();
    let image = null;
    let logo = null;
    let bgImage = null;
    let renderQueued = false;

    const announce = (msg) => {
      status.textContent = msg;
    };

    const save = () => {
      storeItem(STORAGE_KEY, JSON.stringify(state));
    };

    /**
     * Builds a radio picker with a thumbnail canvas per option.
     * @param {!Element} list Container element.
     * @param {!Array<{id: string, label: string}>} items Options.
     * @param {string} bind State key the radios set.
     * @return {!Array<{id: string, canvas: !HTMLCanvasElement}>} Thumbs.
     */
    function buildPicker(list, items, bind) {
      return items.map(({id, label}) => {
        const item = document.createElement("label");
        item.className = "pb-shape";
        const input = document.createElement("input");
        input.className = "pb-shape__input";
        input.type = "radio";
        input.name = bind;
        input.value = id;
        input.dataset.bind = bind;
        const canvas = document.createElement("canvas");
        canvas.className = "pb-shape__canvas";
        canvas.width = 96;
        canvas.height = 56;
        canvas.setAttribute("aria-hidden", "true");
        const text = document.createElement("span");
        text.textContent = label;
        item.append(input, canvas, text);
        list.append(item);
        return {id, canvas};
      });
    }

    const shapeThumbs = buildPicker(shapeList, SHAPES, "shape");
    const patternThumbs = [
      ...buildPicker(
          document.getElementById("pattern-list"), PATTERNS, "pattern"),
      ...buildPicker(
          document.getElementById("holiday-list"), HOLIDAY_PATTERNS,
          "pattern"),
    ];

    /**
     * Updates the value readout for a range input.
     * @param {!Element} el The input.
     */
    function updateOutput(el) {
      if (!el.id) {
        return;
      }
      const out = panel.querySelector(`output[for="${el.id}"]`);
      if (out) {
        out.textContent = `${el.value}${el.dataset.unit || ""}`;
      }
    }

    /**
     * Copies state values into every bound control.
     */
    function syncControls() {
      updateWeights();
      document.querySelectorAll("[data-bind]").forEach((el) => {
        const value = getPath(state, el.dataset.bind);
        if (el.type === "radio") {
          el.checked = el.value === value;
        } else if (el.type === "checkbox") {
          el.checked = Boolean(value);
        } else {
          el.value = value;
        }
        updateOutput(el);
      });
      urlInput.value = state.imageUrl;
      updateGroups();
    }

    /**
     * Fills each weight menu with only the weights its font has, and moves
     * a saved weight the font lacks to the closest one it has.
     */
    function updateWeights() {
      document.querySelectorAll("[data-weight-of]").forEach((select) => {
        const family = state[select.dataset.weightOf];
        const bind = select.dataset.bind;
        state[bind] = closestWeight(family, state[bind]);
        select.replaceChildren(...weightsOf(family).map((weight) =>
          new Option(`${weight} ${WEIGHT_NAMES[weight]}`, weight)));
        select.value = state[bind];
      });
    }

    /**
     * Enables only the settings groups that apply to the current layout.
     */
    function updateGroups() {
      const isFull = state.layout === "full";
      dividerGroup.disabled = isFull;
      textBgGroup.disabled = isFull;
      overlayGroup.disabled = !isFull;
      dividerGroup.hidden = isFull;
      textBgGroup.hidden = isFull;
      overlayGroup.hidden = !isFull;
      overlayGroup.querySelectorAll("[data-overlay-only]").forEach((el) => {
        el.hidden = state.overlayStyle === "none";
      });
      const rules = {
        "data-hide-full": isFull,
        "data-hide-center": isFull && state.fullText === "center",
        "data-hide-blend": state.shape === "blend",
      };
      Object.entries(rules).forEach(([attr, hide]) => {
        document.querySelectorAll(`[${attr}]`).forEach((el) => {
          el.hidden = hide;
        });
      });
      const part = isFull ? "overlay" : "image";
      document.getElementById("lbl-dsplit").textContent =
        `Desktop ${part} width`;
      document.getElementById("lbl-msplit").textContent =
        `Mobile ${part} height`;
      angleInput.disabled = state.shape === "straight";
      gradientGroup.hidden = !state.bgGradient || isFull;
      textBgGroup.querySelectorAll("[data-show]").forEach((el) => {
        el.hidden = el.dataset.show !== state.bgType;
      });
    }

    /**
     * Waits for the fonts the banner uses.
     * @return {!Promise<void>} Resolves when fonts are ready.
     */
    async function ensureFonts() {
      const wanted = [
        `${state.headingWeight} 40px "${state.headingFont}"`,
        `700 40px "${state.bodyFont}"`,
        `800 40px "${state.bodyFont}"`,
        `${state.bodyWeight} 40px "${state.bodyFont}"`,
      ].filter((f) => !loadedFonts.has(f));
      if (!wanted.length || !document.fonts) {
        return;
      }
      try {
        await Promise.all(wanted.map((f) => document.fonts.load(f)));
        wanted.forEach((f) => loadedFonts.add(f));
      } catch (err) {
        announce("A font did not load. Using a fallback font.");
      }
    }

    /**
     * Draws both banners and the shape thumbnails.
     * @return {!Promise<void>} Resolves after drawing.
     */
    async function render() {
      await ensureFonts();
      const words = [state.eyebrow, state.headline, state.button]
          .filter(Boolean).join(". ").replace(/\n/g, " ");
      Object.entries(canvases).forEach(([key, canvas]) => {
        const target = singleTarget(canvas);
        const tight = drawBanner(target, key, state,
            {image, logo, bgImage});
        warnings[key].hidden = !tight;
        const name = key === "desktop" ? "Desktop" : "Mobile";
        canvas.setAttribute("aria-label", `${name} banner: ${words}`);
      });
      shapeThumbs.forEach(({id, canvas}) => {
        drawShapeThumb(canvas, id, state);
      });
      patternThumbs.forEach(({id, canvas}) => {
        drawPatternThumb(canvas, id, state);
      });
    }

    /**
     * Queues a render on the next frame.
     */
    function requestRender() {
      if (renderQueued) {
        return;
      }
      renderQueued = true;
      requestAnimationFrame(async () => {
        renderQueued = false;
        await render();
      });
    }

    /**
     * Uses a loaded image and redraws.
     * @param {string} src Source URL or data URL.
     * @param {boolean} remote True for a remote URL.
     * @return {!Promise<boolean>} True on success.
     */
    async function useImage(src, remote) {
      try {
        image = await loadImage(src, remote);
        requestRender();
        return true;
      } catch (err) {
        announce(remote ?
          "Could not load that URL. The host must allow cross origin use." :
          "Could not read that image file.");
        return false;
      }
    }

    /**
     * Reads a dropped or chosen file.
     * @param {?File} file The image file.
     */
    function readFile(file) {
      if (!file || !file.type.startsWith("image/")) {
        announce("Choose an image file.");
        return;
      }
      const reader = new FileReader();
      reader.addEventListener("load", async () => {
        const dataUrl = String(reader.result);
        const ok = await useImage(dataUrl, false);
        if (!ok) {
          return;
        }
        state.imageUrl = "";
        urlInput.value = "";
        const kept = storeItem(IMAGE_KEY, dataUrl);
        save();
        announce(kept ? `Loaded ${file.name}.` :
          `Loaded ${file.name}. Too large to keep after a reload.`);
      }, {once: true});
      reader.readAsDataURL(file);
    }

    /**
     * Reads a chosen logo file.
     * @param {?File} file The logo file.
     */
    function readLogo(file) {
      if (!file || !file.type.startsWith("image/")) {
        announce("Choose an image file for the logo.");
        return;
      }
      const reader = new FileReader();
      reader.addEventListener("load", async () => {
        const dataUrl = String(reader.result);
        try {
          logo = await loadImage(dataUrl, false);
        } catch (err) {
          announce("Could not read that logo file.");
          return;
        }
        requestRender();
        const kept = storeItem(LOGO_KEY, dataUrl);
        announce(kept ? `Logo loaded: ${file.name}.` :
          `Logo loaded. Too large to keep after a reload.`);
      }, {once: true});
      reader.readAsDataURL(file);
    }

    /**
     * Loads the main image from a remote URL and keeps it in state.
     * @param {string} url Image URL.
     * @param {string} message Announcement on success.
     * @return {!Promise<void>} Resolves after loading.
     */
    async function useImageUrl(url, message) {
      const ok = await useImage(url, true);
      if (ok) {
        state.imageUrl = url;
        urlInput.value = url;
        storeItem(IMAGE_KEY, "");
        save();
        announce(message);
      }
    }

    /**
     * Loads the logo from a remote ImageKit URL and keeps it.
     * @param {string} url Logo URL.
     * @return {!Promise<void>} Resolves after loading.
     */
    async function useLogoUrl(url) {
      try {
        logo = await loadImage(url, true);
      } catch (err) {
        announce("Could not load that logo from ImageKit.");
        return;
      }
      storeItem(LOGO_KEY, url);
      requestRender();
      announce("Logo loaded from ImageKit.");
    }

    /**
     * Wires the ImageKit picker dialog for the image and the logo.
     */
    function initImageKitPicker() {
      const dialog = document.getElementById("ik-picker");
      const title = document.getElementById("ik-title");
      const folderList = document.getElementById("ik-folders");
      const search = document.getElementById("ik-search");
      const grid = document.getElementById("ik-grid");
      const count = document.getElementById("ik-count");
      const folders = readImageLibrary();
      const views = {
        image: folders,
        logo: [
          ...folders.filter(({group}) => group === "Logos"),
          ...folders.filter(({group}) => group !== "Logos"),
        ],
      };
      const lastFolder = {
        image: views.image.length ? views.image[0].path : "",
        logo: views.logo.length ? views.logo[0].path : "",
      };
      let target = "image";
      let opener = null;

      const view = () => views[target];
      const currentFolder = () =>
        view().find(({path}) => path === lastFolder[target]) || view()[0];

      /**
       * Draws the grouped folder list, like Design Studio's picker.
       */
      const renderFolders = () => {
        const searching = search.value.trim() !== "";
        const active = currentFolder();
        const list = view();
        folderList.replaceChildren(...list.flatMap((folder, index) => {
          const {group, name, path, files} = folder;
          const item = document.createElement("li");
          const button = document.createElement("button");
          button.className = "ik-picker__folder";
          button.type = "button";
          button.dataset.path = path;
          button.setAttribute("aria-pressed",
              String(!searching && folder === active));
          button.setAttribute("aria-label",
              `${group}: ${name}, ${files.length} images`);
          const label = document.createElement("span");
          label.className = "ik-picker__folder-name";
          label.textContent = name;
          const total = document.createElement("span");
          total.className = "ik-picker__folder-count";
          total.textContent = String(files.length);
          button.append(label, total);
          item.append(button);
          if (index > 0 && list[index - 1].group === group) {
            return [item];
          }
          const heading = document.createElement("li");
          heading.className = "ik-picker__group";
          heading.textContent = group;
          return [heading, item];
        }));
      };

      /**
       * Builds one thumbnail button.
       * @param {{name: string, url: string}} file Library file.
       * @return {!HTMLLIElement} List item.
       */
      const makeItem = ({name, url}) => {
        const item = document.createElement("li");
        const button = document.createElement("button");
        button.className = "ik-picker__item";
        button.type = "button";
        button.dataset.url = url;
        button.setAttribute("aria-label", `Use ${name}`);
        const thumb = document.createElement("span");
        thumb.className = "ik-picker__thumb";
        const img = document.createElement("img");
        img.src = ikUrl(url, 320);
        img.alt = "";
        img.setAttribute("role", "presentation");
        img.loading = "lazy";
        img.decoding = "async";
        thumb.append(img);
        const label = document.createElement("span");
        label.className = "ik-picker__name";
        label.textContent = name;
        button.append(thumb, label);
        item.append(button);
        return item;
      };

      const renderGrid = () => {
        const raw = search.value.trim();
        const query = raw.toLowerCase();
        const folder = currentFolder();
        const pool = query ?
          mergeFiles(folders)
              .filter(({name}) => name.toLowerCase().includes(query)) :
          (folder ? folder.files : []);
        const shown = pool.slice(0, IK_MAX_RESULTS);
        grid.replaceChildren(...shown.map(makeItem));
        grid.scrollTop = 0;
        const more = pool.length > shown.length ?
          ` Showing the first ${shown.length}. Search to narrow it down.` :
          "";
        const where = query ? `match "${raw}"` :
          `in ${folder ? folder.path : ""}`;
        count.textContent = `${pool.length} images ${where}.${more}`;
      };

      const renderAll = () => {
        renderFolders();
        renderGrid();
      };

      document.querySelectorAll("[data-ik-open]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (!folders.length) {
            announce("No ImageKit library found. Refresh the images in " +
              "Design Studio first.");
            return;
          }
          target = btn.dataset.ikOpen === "logo" ? "logo" : "image";
          opener = btn;
          title.textContent = target === "logo" ?
            "Choose a logo from ImageKit" : "Choose an image from ImageKit";
          search.value = "";
          renderAll();
          dialog.showModal();
          search.focus();
          const pressed = folderList.querySelector('[aria-pressed="true"]');
          if (pressed) {
            pressed.scrollIntoView({block: "nearest"});
          }
        });
      });

      folderList.addEventListener("click", ({target: el}) => {
        const button = el.closest(".ik-picker__folder");
        if (!button) {
          return;
        }
        lastFolder[target] = button.dataset.path;
        search.value = "";
        renderAll();
        const pressed = folderList.querySelector('[aria-pressed="true"]');
        if (pressed) {
          pressed.focus();
        }
      });

      search.addEventListener("input", renderAll);

      grid.addEventListener("click", async ({target: el}) => {
        const button = el.closest(".ik-picker__item");
        if (!button) {
          return;
        }
        const {url} = button.dataset;
        dialog.close();
        if (target === "logo") {
          await useLogoUrl(ikUrl(url, 800));
        } else {
          await useImageUrl(ikUrl(url, 2400), "Image loaded from ImageKit.");
        }
      });

      document.getElementById("ik-close").addEventListener("click", () => {
        dialog.close();
      });

      dialog.addEventListener("close", () => {
        if (opener) {
          opener.focus();
        }
      });
    }

    /**
     * Exports one banner as a file download.
     * @param {string} key Format key.
     * @return {!Promise<boolean>} True once the download starts.
     */
    async function download(key) {
      const {width, height} = FORMATS[key];
      const ext = state.format === "psd" ? "psd" : "webp";
      try {
        const blob = ext === "psd" ?
          await buildPsd(key) :
          await new Promise((resolve) => {
            canvases[key].toBlob(resolve, MIME[ext], 0.92);
          });
        if (!blob) {
          throw new Error("Empty export");
        }
        const name = slugify(state.headline) || "promo";
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `${name}-${key}-${width}x${height}.${ext}`;
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 4000);
        announce(`Downloaded ${link.download}.`);
        return true;
      } catch (err) {
        const messages = {
          [PSD_LOAD_ERROR]: "Could not load the Photoshop exporter. " +
            "Check your connection.",
          SecurityError: "Export blocked by the image host. " +
            "Save the image and upload the file instead.",
        };
        const {name = "", message = ""} = err || {};
        announce(messages[message] || messages[name] ||
          `Export failed: ${message || "unknown error"}.`);
        return false;
      }
    }

    /**
     * Builds a layered Photoshop file for one banner.
     * @param {string} key Format key.
     * @return {!Promise<!Blob>} The PSD file.
     */
    async function buildPsd(key) {
      const {width, height} = FORMATS[key];
      const lib = await loadPsdLibrary().catch(() => null);
      if (!lib || typeof lib.writePsd !== "function") {
        throw new Error(PSD_LOAD_ERROR);
      }
      const layers = layerTarget(width, height);
      drawBanner(layers, key, state, {image, logo, bgImage});
      const children = layers.list.map(({name, canvas}) => {
        const spec = layers.texts.get(name);
        if (!spec) {
          return {name, canvas};
        }
        const effects = spec.shadow > 0 ?
          {effects: psdShadow(spec.shadow, spec.size)} : {};
        return {name, canvas, text: psdText(spec), ...effects};
      });
      const buffer = lib.writePsd(
          {width, height, canvas: canvases[key], children});
      return new Blob([buffer], {type: MIME.psd});
    }

    const undoBtn = document.getElementById("btn-undo");
    const redoBtn = document.getElementById("btn-redo");
    const undoStack = [];
    const redoStack = [];

    /**
     * Serializes the settings that undo tracks. The image URL and the
     * download format are left out so undo never swaps the photo.
     * @return {string} JSON snapshot.
     */
    const snapshot = () => {
      const {imageUrl, format, ...settings} = state;
      return JSON.stringify(settings);
    };

    let committed = snapshot();

    const updateHistoryButtons = () => {
      undoBtn.disabled = !undoStack.length;
      redoBtn.disabled = !redoStack.length;
    };

    /**
     * Records the current settings as one undo step if they changed.
     */
    function commit() {
      const now = snapshot();
      if (now === committed) {
        return;
      }
      undoStack.push(committed);
      if (undoStack.length > HISTORY_LIMIT) {
        undoStack.shift();
      }
      redoStack.length = 0;
      committed = now;
      updateHistoryButtons();
    }

    /**
     * Moves one step through the history.
     * @param {!Array<string>} from Stack to take the step from.
     * @param {!Array<string>} to Stack that receives the current state.
     * @param {string} message Announcement after the step.
     */
    function step(from, to, message) {
      commit();
      if (!from.length) {
        return;
      }
      to.push(committed);
      committed = from.pop();
      Object.assign(state, JSON.parse(committed));
      syncControls();
      save();
      requestRender();
      updateHistoryButtons();
      announce(message);
    }

    const undo = () => step(undoStack, redoStack, "Undone.");
    const redo = () => step(redoStack, undoStack, "Redone.");

    undoBtn.addEventListener("click", undo);
    redoBtn.addEventListener("click", redo);

    panel.addEventListener("change", commit);

    document.addEventListener("keydown", (event) => {
      const {key, ctrlKey, metaKey, shiftKey, target} = event;
      if (!(ctrlKey || metaKey)) {
        return;
      }
      const lower = key.toLowerCase();
      const isUndo = lower === "z" && !shiftKey;
      const isRedo = lower === "y" || (lower === "z" && shiftKey);
      if (!isUndo && !isRedo) {
        return;
      }
      const typing = target.matches(
          "textarea, input:not([type=range]):not([type=checkbox])" +
          ":not([type=radio]):not([type=color])");
      if (typing || target.closest("dialog[open]")) {
        return;
      }
      event.preventDefault();
      if (isUndo) {
        undo();
      } else {
        redo();
      }
    });

    panel.addEventListener("input", ({target}) => {
      const path = target.dataset.bind;
      if (!path || (target.type === "radio" && !target.checked)) {
        return;
      }
      const value = (() => {
        switch (target.type) {
          case "range":
          case "number":
            return Number(target.value);
          case "checkbox":
            return target.checked;
          default:
            return target.value;
        }
      })();
      setPath(state, path, value);
      if (path === "fullText") {
        state.align = {start: "left", center: "center", end: "right"}[value];
        syncControls();
      }
      if (path === "headingFont" || path === "bodyFont") {
        updateWeights();
      }
      updateOutput(target);
      updateGroups();
      save();
      requestRender();
    });

    document.getElementById("ctl-format").addEventListener("input",
        ({target}) => {
          state.format = target.value;
          save();
        });

    document.getElementById("btn-swap").addEventListener("click", () => {
      const flip = (v) => (v === "start" ? "end" : "start");
      state.desktop.imageSide = flip(state.desktop.imageSide);
      state.mobile.imageSide = flip(state.mobile.imageSide);
      if (state.fullText !== "center") {
        state.fullText = flip(state.fullText);
      }
      syncControls();
      save();
      commit();
      requestRender();
      announce("Swapped image and text sides.");
    });

    document.getElementById("ctl-file").addEventListener("change",
        ({target}) => {
          readFile(target.files[0]);
          target.value = "";
        });

    document.getElementById("ctl-logo").addEventListener("change",
        ({target}) => {
          readLogo(target.files[0]);
          target.value = "";
        });

    document.getElementById("btn-clear-logo").addEventListener("click", () => {
      logo = null;
      storeItem(LOGO_KEY, "");
      requestRender();
      announce("Logo removed.");
    });

    document.getElementById("btn-url").addEventListener("click", async () => {
      const url = urlInput.value.trim();
      if (!url) {
        announce("Enter an image URL first.");
        return;
      }
      await useImageUrl(url, "Image loaded from URL.");
    });

    urlInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        document.getElementById("btn-url").click();
      }
    });

    initImageKitPicker();

    document.getElementById("btn-clear").addEventListener("click", () => {
      image = null;
      state.imageUrl = "";
      storeItem(IMAGE_KEY, "");
      syncControls();
      save();
      requestRender();
      announce("Image removed.");
    });

    /**
     * Reads a background image file and keeps it.
     * @param {?File} file The chosen file.
     */
    function readBg(file) {
      if (!file || !file.type.startsWith("image/")) {
        announce("Choose an image file for the background.");
        return;
      }
      const reader = new FileReader();
      reader.addEventListener("load", async () => {
        const dataUrl = String(reader.result);
        try {
          bgImage = await loadImage(dataUrl, false);
        } catch (err) {
          announce("Could not read that background file.");
          return;
        }
        requestRender();
        const kept = storeItem(BG_KEY, dataUrl);
        announce(kept ? `Background loaded: ${file.name}.` :
          "Background loaded. Too large to keep after a reload.");
      }, {once: true});
      reader.readAsDataURL(file);
    }

    document.getElementById("ctl-bg-file").addEventListener("change",
        ({target}) => {
          readBg(target.files[0]);
          target.value = "";
        });

    document.getElementById("btn-clear-bg").addEventListener("click", () => {
      bgImage = null;
      storeItem(BG_KEY, "");
      requestRender();
      announce("Background image removed.");
    });

    document.getElementById("btn-clear-all").addEventListener("click", () => {
      if (!window.confirm("Warning: this deletes everything. The image, " +
          "logo, background image, text and all settings will be removed. " +
          "Images cannot be brought back with Undo. Continue?")) {
        return;
      }
      image = null;
      logo = null;
      bgImage = null;
      storeItem(IMAGE_KEY, "");
      storeItem(LOGO_KEY, "");
      storeItem(BG_KEY, "");
      Object.assign(state, clone(DEFAULTS));
      syncControls();
      save();
      commit();
      requestRender();
      announce("Cleared. Starting fresh.");
    });

    document.querySelectorAll("[data-download]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await render();
        await download(btn.dataset.download);
      });
    });

    const downloadAll = document.getElementById("btn-download-all");
    downloadAll.addEventListener("click", async () => {
      downloadAll.disabled = true;
      await render();
      const desktopOk = await download("desktop");
      if (desktopOk) {
        await new Promise((resolve) => {
          setTimeout(resolve, DOWNLOAD_GAP_MS);
        });
        const mobileOk = await download("mobile");
        if (mobileOk) {
          announce("Downloaded desktop and mobile banners.");
        }
      }
      downloadAll.disabled = false;
    });

    ["dragover", "drop"].forEach((type) => {
      document.addEventListener(type, (event) => {
        event.preventDefault();
      });
    });

    const dropZones = [
      {zone: stage, read: readFile},
      {zone: document.querySelector('[for="ctl-file"]'), read: readFile},
      {zone: document.querySelector('[for="ctl-logo"]'), read: readLogo},
      {zone: document.querySelector('[for="ctl-bg-file"]'), read: readBg},
    ];
    dropZones.forEach(({zone, read}) => {
      const highlight = read === readFile ? stage : zone;
      const cls = read === readFile ? "pb-stage--drop" : "pb-drop--active";
      zone.addEventListener("dragover", () => {
        highlight.classList.add(cls);
      });
      zone.addEventListener("dragleave", () => {
        highlight.classList.remove(cls);
      });
      zone.addEventListener("drop", (event) => {
        event.stopPropagation();
        event.preventDefault();
        highlight.classList.remove(cls);
        read(event.dataTransfer.files[0]);
      });
    });

    const bar = document.querySelector(".pb-bar");
    const setBarHeight = () => {
      document.documentElement.style.setProperty("--pb-bar-height",
          `${bar.getBoundingClientRect().height}px`);
    };
    setBarHeight();
    if ("ResizeObserver" in window) {
      new ResizeObserver(setBarHeight).observe(bar);
    }

    syncControls();
    committed = snapshot();
    requestRender();

    const readStored = (storeKey) => {
      try {
        return localStorage.getItem(storeKey) || "";
      } catch (err) {
        return "";
      }
    };
    const savedImage = readStored(IMAGE_KEY);
    const savedLogo = readStored(LOGO_KEY);
    const savedBg = readStored(BG_KEY);
    if (savedBg.startsWith("data:image/")) {
      (async () => {
        try {
          bgImage = await loadImage(savedBg, false);
          requestRender();
        } catch (err) {
          storeItem(BG_KEY, "");
        }
      })();
    }
    const logoIsRemote = savedLogo.startsWith(IK_HOST);
    if (savedLogo.startsWith("data:image/") || logoIsRemote) {
      (async () => {
        try {
          logo = await loadImage(savedLogo, logoIsRemote);
          requestRender();
        } catch (err) {
          storeItem(LOGO_KEY, "");
        }
      })();
    }
    if (savedImage.startsWith("data:image/")) {
      useImage(savedImage, false);
    } else if (state.imageUrl) {
      useImage(state.imageUrl, true);
    }

    if (document.fonts) {
      document.fonts.ready.then(() => requestRender());
    }
  }

  if (document.readyState === "complete") {
    initializeApp();
  } else {
    window.addEventListener("load", initializeApp, {once: true});
  }
})();
