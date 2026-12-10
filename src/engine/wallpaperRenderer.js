/* Extreme-Quality Wallpaper Composition Renderer
   Renders 6 distinct wallpaper styles at both interactive preview speed and
   full native 4K / 5K Retina export resolutions with device safe-zone framing. */

import {
  applyProEnhancement,
  hexToRgb,
  progressiveScaleCanvas,
} from "./aiEngine";
import { drawBarcode } from "./code128";
import { drawChromeText } from "./stamps";

function rgba(hex, alpha) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, rad);
}

/* Compute cover rectangle centered on focal point (fx, fy) + user offset/zoom */
function computeCoverRect(srcW, srcH, dstW, dstH, fx, fy, offsetX, offsetY, zoom) {
  const baseScale = Math.max(dstW / srcW, dstH / srcH) * zoom;
  const drawW = srcW * baseScale;
  const drawH = srcH * baseScale;
  const extraX = drawW - dstW;
  const extraY = drawH - dstH;

  let dx = -extraX * fx + offsetX * dstW * 0.45;
  let dy = -extraY * fy + offsetY * dstH * 0.45;

  // Gently clamp when zoom >= 1 so no harsh gaps appear on cover backdrop
  if (extraX >= 0) {
    dx = Math.min(0, Math.max(-extraX, dx));
  }
  if (extraY >= 0) {
    dy = Math.min(0, Math.max(-extraY, dy));
  }
  return { x: dx, y: dy, w: drawW, h: drawH };
}

/* Draw blurred ambient backdrop that smoothly extends image edges */
function drawAmbientBackdrop(ctx, img, w, h, blurAmount, brightness = 0.62, saturate = 1.38) {
  const blurPx = Math.max(12, Math.round((blurAmount / 100) * Math.min(w, h) * 0.085));
  const overscan = blurPx * 2.4;

  // Render at 1/4 resolution for buttery speed + extra silky gaussian blur
  const smallW = Math.max(120, Math.round(w * 0.25));
  const smallH = Math.max(120, Math.round(h * 0.25));
  const off = document.createElement("canvas");
  off.width = smallW;
  off.height = smallH;
  const g = off.getContext("2d");

  const sw = img.naturalWidth || img.width;
  const sh = img.naturalHeight || img.height;
  const scale = Math.max((smallW + overscan * 0.5) / sw, (smallH + overscan * 0.5) / sh);
  const dw = sw * scale;
  const dh = sh * scale;

  g.filter = `blur(${Math.max(6, Math.round(blurPx * 0.35))}px) saturate(${saturate}) brightness(${brightness})`;
  g.drawImage(img, (smallW - dw) / 2, (smallH - dh) / 2, dw, dh);
  g.filter = "none";

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(off, 0, 0, w, h);
  ctx.restore();
}

/* Draw rich multi-orb Apple-style mesh gradient sampled from image palette */
function drawSpatialMeshBackdrop(ctx, w, h, palette, seed = 1) {
  ctx.save();
  // Deep OLED base
  const base = ctx.createLinearGradient(0, 0, w * 0.65, h);
  base.addColorStop(0, palette.deep);
  base.addColorStop(0.55, palette.mid);
  base.addColorStop(1, palette.deep);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // Soft luminous color orbs
  const orbs = [
    { x: 0.22 + (seed % 3) * 0.04, y: 0.24, r: 0.72, color: palette.vibrant, a: 0.52 },
    { x: 0.8 - (seed % 2) * 0.05, y: 0.32, r: 0.68, color: palette.secondary, a: 0.46 },
    { x: 0.5, y: 0.84, r: 0.78, color: palette.mid, a: 0.58 },
    { x: 0.52, y: 0.46, r: 0.52, color: palette.light, a: 0.16 },
  ];

  ctx.globalCompositeOperation = "screen";
  for (const orb of orbs) {
    const cx = orb.x * w;
    const cy = orb.y * h;
    const rad = orb.r * Math.max(w, h);
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    grad.addColorStop(0, rgba(orb.color, orb.a));
    grad.addColorStop(0.5, rgba(orb.color, orb.a * 0.32));
    grad.addColorStop(1, rgba(orb.color, 0));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

/* Draw crisp high-res image inside a destination rect using progressive scaling */
function drawCrispImage(ctx, img, dx, dy, dw, dh, highQuality) {
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (highQuality) {
    const scaled = progressiveScaleCanvas(img, dw, dh);
    ctx.drawImage(scaled, dx, dy, dw, dh);
  } else {
    ctx.drawImage(img, dx, dy, dw, dh);
  }
  ctx.restore();
}

/* Draw subtle vignette around edges for OLED contrast & depth */
function drawVignette(ctx, w, h, amount = 35) {
  if (amount <= 0) return;
  const alpha = (amount / 100) * 0.68;
  const cx = w / 2;
  const cy = h / 2;
  const inner = Math.min(w, h) * 0.32;
  const outer = Math.hypot(w, h) * 0.56;
  const grad = ctx.createRadialGradient(cx, cy, inner, cx, cy, outer);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(0.7, `rgba(0,0,0,${alpha * 0.32})`);
  grad.addColorStop(1, `rgba(0,0,0,${alpha})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

/* Helper to compute safe inner box on target device */
function getSafeRect(w, h, safeZone) {
  const sx = safeZone.left * w;
  const sy = safeZone.top * h;
  const sw = w * (1 - safeZone.left - safeZone.right);
  const sh = h * (1 - safeZone.top - safeZone.bottom);
  return { x: sx, y: sy, w: sw, h: sh };
}

/* ── Horizon-Matched Wing Extension (engineered for Mobile Portrait → Mac/Desktop) ──
   Mirrors & stretches edge strips row-for-row so sky, horizon, lighting & floor
   flow seamlessly across wide screens, then melts the crisp center hero on top. */
function drawWingExtensionBackdrop(ctx, img, w, h, heroRect, blurAmount) {
  const sw = img.naturalWidth || img.width;
  const sh = img.naturalHeight || img.height;

  // Build low-res working buffer for silky continuous horizontal edge flow
  const bw = Math.max(240, Math.round(w * 0.3));
  const bh = Math.max(160, Math.round(h * 0.3));
  const sxScale = bw / w;
  const syScale = bh / h;

  const hx = heroRect.x * sxScale;
  const hy = heroRect.y * syScale;
  const hw = heroRect.w * sxScale;
  const hh = heroRect.h * syScale;

  const buf = document.createElement("canvas");
  buf.width = bw;
  buf.height = bh;
  const g = buf.getContext("2d");
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "high";

  // 1. Base blurred vertical-matched ambient layer so top/bottom gaps never show
  g.drawImage(img, 0, 0, sw, sh, 0, 0, bw, bh);

  // 2. Left wing: mirror the left 22% strip of the mobile photo outward to x=0
  const stripW = Math.max(8, Math.round(sw * 0.22));
  if (hx > 1) {
    g.save();
    g.translate(hx, hy);
    g.scale(-1, 1);
    g.drawImage(img, 0, 0, stripW, sh, 0, 0, hx + 4, hh);
    g.restore();
  }

  // 3. Right wing: mirror the right 22% strip of the mobile photo outward to x=bw
  const rightStart = hx + hw;
  const rightGap = bw - rightStart;
  if (rightGap > 1) {
    g.save();
    g.translate(rightStart + rightGap, hy);
    g.scale(-1, 1);
    g.drawImage(img, sw - stripW, 0, stripW, sh, 0, 0, rightGap + 4, hh);
    g.restore();
  }

  // 4. Top / bottom wings if landscape image is converted to tall phone
  const stripH = Math.max(8, Math.round(sh * 0.22));
  if (hy > 1) {
    g.save();
    g.translate(hx, hy);
    g.scale(1, -1);
    g.drawImage(img, 0, 0, sw, stripH, 0, 0, hw, hy + 4);
    g.restore();
  }
  const bottomStart = hy + hh;
  const bottomGap = bh - bottomStart;
  if (bottomGap > 1) {
    g.save();
    g.translate(hx, bottomStart + bottomGap);
    g.scale(1, -1);
    g.drawImage(img, 0, sh - stripH, sw, stripH, 0, 0, hw, bottomGap + 4);
    g.restore();
  }

  // 5. Draw center hero in buffer so blur transition has zero dark seam
  g.drawImage(img, 0, 0, sw, sh, hx, hy, hw, hh);

  // 6. Apply silky Gaussian depth-of-field blur to the extended wings
  const blurPx = Math.max(8, Math.round((blurAmount / 100) * Math.min(bw, bh) * 0.14));
  const blurred = document.createElement("canvas");
  blurred.width = bw;
  blurred.height = bh;
  const bctx = blurred.getContext("2d");
  bctx.filter = `blur(${blurPx}px) saturate(1.18) brightness(0.84)`;
  bctx.drawImage(buf, -blurPx, -blurPx, bw + blurPx * 2, bh + blurPx * 2);
  bctx.filter = "none";

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(blurred, 0, 0, w, h);
  ctx.restore();
}

/* ── Main Wallpaper Renderer ─────────────────────────────────────────────────
   Returns { canvas, foregroundCanvas? } — foregroundCanvas is optionally
   returned in preview mode for true iOS Lock Screen Depth Effect! */
export function renderWallpaper({
  sourceImage,
  cutoutImage = null,
  palette,
  focal,
  device,
  settings,
  targetWidth,
  targetHeight,
  highQuality = false,
  homeScreenBlur = false,
}) {
  const w = Math.max(1, Math.round(targetWidth || device.width));
  const h = Math.max(1, Math.round(targetHeight || device.height));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  const {
    style = "ambient-fit",
    lut = "pro",
    zoom = 1.0,
    offsetX = 0,
    offsetY = 0,
    sharpness = 42,
    grain = 10,
    vignette = 30,
    bgBlur = 65,
    rimGlow = 55,
    title = "POSTERLAB",
    subtitle = "STUDIO MASTER",
    useCutout = Boolean(cutoutImage),
    dither = true,
    seed = 1,
  } = settings;

  const srcW = sourceImage.naturalWidth || sourceImage.width;
  const srcH = sourceImage.naturalHeight || sourceImage.height;
  const srcAspect = srcW / srcH;
  const dstAspect = w / h;
  const aspectMismatch = Math.max(srcAspect / dstAspect, dstAspect / srcAspect);
  const safe = getSafeRect(w, h, device.safeZone);
  const fx = focal?.cx ?? 0.5;
  const fy = focal?.cy ?? 0.46;

  // Track foreground cutout placement if Depth Effect preview is possible
  let depthPlacement = null;

  /* ── STYLE 0: PHONE → MAC EXTEND (Seamless Horizon-Matched Wing Extension) ─ */
  if (style === "mobile-to-mac") {
    // Fit the full mobile wallpaper cleanly into the target screen height (or width)
    const fitScale = Math.min(w / srcW, h / srcH) * zoom;
    const dw = srcW * fitScale;
    const dh = srcH * fitScale;
    const dx = (w - dw) / 2 + offsetX * w * 0.42;
    const dy = (h - dh) / 2 + offsetY * h * 0.42;
    const heroRect = { x: dx, y: dy, w: dw, h: dh };

    drawWingExtensionBackdrop(ctx, sourceImage, w, h, heroRect, bgBlur);

    // Subtle atmospheric color unification glow behind the hero
    if (rimGlow > 0) {
      const grad = ctx.createRadialGradient(
        dx + dw / 2,
        dy + dh / 2,
        Math.min(dw, dh) * 0.12,
        dx + dw / 2,
        dy + dh / 2,
        Math.max(w, h) * 0.52
      );
      grad.addColorStop(0, rgba(palette.vibrant, (rimGlow / 100) * 0.24));
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Draw crisp progressively-upscaled hero with silky feathered side seams
    const hero = document.createElement("canvas");
    hero.width = Math.max(2, Math.ceil(dw));
    hero.height = Math.max(2, Math.ceil(dh));
    const hctx = hero.getContext("2d");
    drawCrispImage(hctx, sourceImage, 0, 0, hero.width, hero.height, highQuality);

    hctx.globalCompositeOperation = "destination-in";
    const needSideFeather = dw < w * 0.98;
    const needVertFeather = dh < h * 0.98;

    if (needSideFeather) {
      const stop = 0.14;
      const maskX = hctx.createLinearGradient(0, 0, hero.width, 0);
      maskX.addColorStop(0, "rgba(0,0,0,0)");
      maskX.addColorStop(stop, "rgba(0,0,0,1)");
      maskX.addColorStop(1 - stop, "rgba(0,0,0,1)");
      maskX.addColorStop(1, "rgba(0,0,0,0)");
      hctx.fillStyle = maskX;
      hctx.fillRect(0, 0, hero.width, hero.height);
    }
    if (needVertFeather) {
      const stop = 0.14;
      const maskY = hctx.createLinearGradient(0, 0, 0, hero.height);
      maskY.addColorStop(0, "rgba(0,0,0,0)");
      maskY.addColorStop(stop, "rgba(0,0,0,1)");
      maskY.addColorStop(1 - stop, "rgba(0,0,0,1)");
      maskY.addColorStop(1, "rgba(0,0,0,0)");
      hctx.fillStyle = maskY;
      hctx.fillRect(0, 0, hero.width, hero.height);
    }

    ctx.drawImage(hero, dx, dy, dw, dh);

    if (cutoutImage && useCutout) {
      depthPlacement = { img: cutoutImage, x: dx, y: dy, w: dw, h: dh };
    }

    drawVignette(ctx, w, h, vignette);
  }

  /* ── STYLE 1: ADAPTIVE FULL-BLEED (Seamless AI Fit) ─────────────────────── */
  else if (style === "ambient-fit") {
    drawAmbientBackdrop(ctx, sourceImage, w, h, bgBlur, 0.58, 1.35);

    // If aspect ratios are reasonably close (< 1.55x), do full crisp focal cover;
    // otherwise smoothly feather-blend the contained full image into the ambient aura!
    if (aspectMismatch <= 1.55 || zoom > 1.25) {
      const rect = computeCoverRect(srcW, srcH, w, h, fx, fy, offsetX, offsetY, zoom);
      drawCrispImage(ctx, sourceImage, rect.x, rect.y, rect.w, rect.h, highQuality);
    } else {
      // Soft ambient hero fit: no ugly cropping of the original artwork
      const fitScale = Math.min(w / srcW, h / srcH) * zoom;
      const dw = srcW * fitScale;
      const dh = srcH * fitScale;
      const dx = (w - dw) / 2 + offsetX * w * 0.35;
      const dy = (h - dh) / 2 + offsetY * h * 0.35;

      // Render hero onto offscreen canvas with soft feathered edges so it melts into backdrop
      const hero = document.createElement("canvas");
      hero.width = Math.ceil(dw);
      hero.height = Math.ceil(dh);
      const hctx = hero.getContext("2d");
      drawCrispImage(hctx, sourceImage, 0, 0, hero.width, hero.height, highQuality);

      const feather = Math.round(Math.min(hero.width, hero.height) * 0.08);
      hctx.globalCompositeOperation = "destination-in";
      const maskX = hctx.createLinearGradient(0, 0, hero.width, 0);
      const fxStop = Math.min(0.22, feather / hero.width);
      maskX.addColorStop(0, "rgba(0,0,0,0)");
      maskX.addColorStop(fxStop, "rgba(0,0,0,1)");
      maskX.addColorStop(1 - fxStop, "rgba(0,0,0,1)");
      maskX.addColorStop(1, "rgba(0,0,0,0)");
      hctx.fillStyle = maskX;
      hctx.fillRect(0, 0, hero.width, hero.height);

      const maskY = hctx.createLinearGradient(0, 0, 0, hero.height);
      const fyStop = Math.min(0.22, feather / hero.height);
      maskY.addColorStop(0, "rgba(0,0,0,0)");
      maskY.addColorStop(fyStop, "rgba(0,0,0,1)");
      maskY.addColorStop(1 - fyStop, "rgba(0,0,0,1)");
      maskY.addColorStop(1, "rgba(0,0,0,0)");
      hctx.fillStyle = maskY;
      hctx.fillRect(0, 0, hero.width, hero.height);

      ctx.drawImage(hero, dx, dy, dw, dh);
    }

    // Optional AI cutout accent glow when active
    if (cutoutImage && useCutout && rimGlow > 0) {
      const rect = computeCoverRect(srcW, srcH, w, h, fx, fy, offsetX, offsetY, zoom);
      if (aspectMismatch <= 1.55 || zoom > 1.25) {
        depthPlacement = { img: cutoutImage, ...rect };
      }
    }
    drawVignette(ctx, w, h, vignette);
  }

  /* ── STYLE 2: SPATIAL AURA (Apple Depth Studio) ─────────────────────────── */
  else if (style === "spatial-aura") {
    drawSpatialMeshBackdrop(ctx, w, h, palette, seed);

    // Subtle organic frosted photo undertone so background feels alive
    ctx.save();
    ctx.globalAlpha = 0.24;
    drawAmbientBackdrop(ctx, sourceImage, w, h, Math.max(70, bgBlur), 0.72, 1.5);
    ctx.restore();

    const activeImg = cutoutImage && useCutout ? cutoutImage : sourceImage;
    const isPhone = device.category === "phone";

    // Fit subject smartly inside safe zone (on iPhone, slightly higher so head overlaps clock!)
    const targetBoxW = isPhone ? w * 0.94 : safe.w * 0.82;
    const targetBoxH = isPhone ? h * 0.76 : safe.h * 0.92;
    const fitScale = Math.min(targetBoxW / srcW, targetBoxH / srcH) * zoom;
    const dw = srcW * fitScale;
    const dh = srcH * fitScale;
    const dx = (w - dw) / 2 + offsetX * w * 0.35;
    const dy = isPhone
      ? h * 0.22 + (h * 0.78 - dh) * 0.55 + offsetY * h * 0.32
      : safe.y + (safe.h - dh) * 0.54 + offsetY * h * 0.32;

    // Luminous rim halo behind subject
    if (rimGlow > 0) {
      const glowAlpha = (rimGlow / 100) * 0.55;
      const gcx = dx + dw * fx;
      const gcy = dy + dh * fy;
      const grad = ctx.createRadialGradient(gcx, gcy, Math.min(dw, dh) * 0.08, gcx, gcy, Math.max(dw, dh) * 0.62);
      grad.addColorStop(0, rgba(palette.vibrant, glowAlpha));
      grad.addColorStop(0.45, rgba(palette.secondary, glowAlpha * 0.4));
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    if (cutoutImage && useCutout) {
      // Crisp floating AI subject with studio depth shadow
      ctx.save();
      ctx.shadowColor = rgba(palette.deep, 0.75);
      ctx.shadowBlur = Math.round(Math.min(w, h) * 0.045);
      ctx.shadowOffsetY = Math.round(Math.min(w, h) * 0.018);
      drawCrispImage(ctx, activeImg, dx, dy, dw, dh, highQuality);
      ctx.restore();
      depthPlacement = { img: cutoutImage, x: dx, y: dy, w: dw, h: dh };
    } else {
      // Smooth architectural rounded portal when cutout hasn't been run yet
      const cardR = Math.round(Math.min(dw, dh) * 0.06);
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.55)";
      ctx.shadowBlur = Math.round(Math.min(w, h) * 0.055);
      ctx.shadowOffsetY = Math.round(Math.min(w, h) * 0.02);
      drawRoundedRectPath(ctx, dx, dy, dw, dh, cardR);
      ctx.fillStyle = palette.deep;
      ctx.fill();
      ctx.restore();

      ctx.save();
      drawRoundedRectPath(ctx, dx, dy, dw, dh, cardR);
      ctx.clip();
      drawCrispImage(ctx, sourceImage, dx, dy, dw, dh, highQuality);
      ctx.restore();

      ctx.save();
      drawRoundedRectPath(ctx, dx, dy, dw, dh, cardR);
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = Math.max(2, w * 0.0014);
      ctx.stroke();
      ctx.restore();
    }

    drawVignette(ctx, w, h, Math.round(vignette * 0.75));
  }

  /* ── STYLE 3: LIQUID GLASS STUDIO (Frosted Card over Velvety Ambient) ───── */
  else if (style === "liquid-glass") {
    drawAmbientBackdrop(ctx, sourceImage, w, h, Math.max(55, bgBlur), 0.56, 1.48);

    // Subtle specular mesh wash
    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    const sheen = ctx.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, rgba(palette.light, 0.25));
    sheen.addColorStop(0.5, rgba(palette.vibrant, 0.14));
    sheen.addColorStop(1, rgba(palette.deep, 0.45));
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // Inner glass frame safely inside OS zones
    const padX = safe.w * 0.08;
    const padY = safe.h * 0.08;
    const maxW = safe.w - padX * 2;
    const maxH = safe.h - padY * 2;
    const fit = Math.min(maxW / srcW, maxH / srcH);
    const imgW = srcW * fit * Math.min(1.18, Math.max(0.75, zoom));
    const imgH = srcH * fit * Math.min(1.18, Math.max(0.75, zoom));

    const bezel = Math.round(Math.min(w, h) * 0.018);
    const cardW = imgW + bezel * 2;
    const cardH = imgH + bezel * 2;
    const cardX = safe.x + (safe.w - cardW) / 2 + offsetX * w * 0.25;
    const cardY = safe.y + (safe.h - cardH) / 2 + offsetY * h * 0.25;
    const outerR = Math.round(Math.min(cardW, cardH) * 0.055);
    const innerR = Math.max(8, outerR - bezel * 0.55);

    // Deep ambient elevation shadow
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.62)";
    ctx.shadowBlur = Math.round(Math.min(w, h) * 0.065);
    ctx.shadowOffsetY = Math.round(Math.min(w, h) * 0.028);
    drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, outerR);
    ctx.fillStyle = "rgba(255,255,255,0.11)";
    ctx.fill();
    ctx.restore();

    // Translucent frosted glass rim fill
    ctx.save();
    drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, outerR);
    const glassFill = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
    glassFill.addColorStop(0, "rgba(255,255,255,0.26)");
    glassFill.addColorStop(0.5, "rgba(255,255,255,0.08)");
    glassFill.addColorStop(1, rgba(palette.vibrant, 0.2));
    ctx.fillStyle = glassFill;
    ctx.fill();
    ctx.restore();

    // Crisp hero image inside glass card
    const ix = cardX + bezel;
    const iy = cardY + bezel;
    ctx.save();
    drawRoundedRectPath(ctx, ix, iy, imgW, imgH, innerR);
    ctx.clip();
    drawCrispImage(ctx, sourceImage, ix, iy, imgW, imgH, highQuality);
    ctx.restore();

    // Specular liquid glass edge highlight
    ctx.save();
    drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, outerR);
    const borderGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
    borderGrad.addColorStop(0, "rgba(255,255,255,0.68)");
    borderGrad.addColorStop(0.45, "rgba(255,255,255,0.16)");
    borderGrad.addColorStop(1, rgba(palette.light, 0.45));
    ctx.strokeStyle = borderGrad;
    ctx.lineWidth = Math.max(2, Math.min(w, h) * 0.0022);
    ctx.stroke();
    ctx.restore();

    drawVignette(ctx, w, h, vignette);
  }

  /* ── STYLE 4: CINEMATIC 35MM FILM STILL ─────────────────────────────────── */
  else if (style === "cinematic-film") {
    ctx.fillStyle = "#06070a";
    ctx.fillRect(0, 0, w, h);

    // Subtle dark atmospheric spill behind cinema frame
    ctx.save();
    ctx.globalAlpha = 0.28;
    drawAmbientBackdrop(ctx, sourceImage, w, h, 80, 0.5, 1.25);
    ctx.restore();

    // Anamorphic/cinematic frame cleanly positioned in safe area
    const marginX = safe.w * 0.055;
    const frameW = safe.w - marginX * 2;
    const targetFrameAspect = device.category === "phone" ? 0.78 : 2.15;
    const frameH = Math.min(safe.h * 0.82, frameW / targetFrameAspect);
    const frameX = safe.x + (safe.w - frameW) / 2;
    const frameY = safe.y + (safe.h - frameH) / 2;

    // Warm halation outer glow
    ctx.save();
    ctx.shadowColor = rgba(palette.vibrant, 0.35);
    ctx.shadowBlur = Math.round(Math.min(w, h) * 0.04);
    ctx.fillStyle = "#000000";
    ctx.fillRect(frameX, frameY, frameW, frameH);
    ctx.restore();

    // Draw focal-framed image inside cinema window
    ctx.save();
    ctx.beginPath();
    ctx.rect(frameX, frameY, frameW, frameH);
    ctx.clip();
    const cover = computeCoverRect(srcW, srcH, frameW, frameH, fx, fy, offsetX, offsetY, zoom);
    drawCrispImage(ctx, sourceImage, frameX + cover.x, frameY + cover.y, cover.w, cover.h, highQuality);

    // Subtle warm film halation overlay
    ctx.globalCompositeOperation = "screen";
    const halation = ctx.createRadialGradient(
      frameX + frameW * fx,
      frameY + frameH * fy,
      0,
      frameX + frameW * fx,
      frameY + frameH * fy,
      Math.max(frameW, frameH) * 0.65
    );
    halation.addColorStop(0, rgba(palette.light, 0.12));
    halation.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halation;
    ctx.fillRect(frameX, frameY, frameW, frameH);
    ctx.restore();

    // Crisp hairline film gate border
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = Math.max(1.2, Math.min(w, h) * 0.0012);
    ctx.strokeRect(frameX, frameY, frameW, frameH);

    // Film still micro-caption below cinema frame
    const fontSize = Math.max(11, Math.round(Math.min(w, h) * 0.013));
    ctx.save();
    ctx.font = `600 ${fontSize}px 'JetBrains Mono', monospace`;
    ctx.fillStyle = "rgba(255,255,255,0.58)";
    ctx.textBaseline = "top";
    const captionY = Math.min(h - fontSize * 2.2, frameY + frameH + fontSize * 1.15);
    ctx.textAlign = "left";
    ctx.fillText(`35MM // ${String(title || "UNTITLED").toUpperCase()}`, frameX, captionY);
    ctx.textAlign = "right";
    ctx.fillText(`${device.width}×${device.height}  ${String(lut).toUpperCase()}`, frameX + frameW, captionY);
    ctx.restore();

    drawVignette(ctx, w, h, Math.max(25, vignette));
  }

  /* ── STYLE 5: EDITORIAL STUDIO (Gallery Matte + Palette Swatches) ───────── */
  else if (style === "editorial-minimal") {
    // Rich obsidian gallery matte
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, palette.deep);
    bg.addColorStop(1, "#090a0f");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Ultra-subtle architectural grid hairlines
    ctx.save();
    ctx.strokeStyle = rgba(palette.light, 0.06);
    ctx.lineWidth = Math.max(1, Math.min(w, h) * 0.0008);
    ctx.strokeRect(safe.x, safe.y, safe.w, safe.h);
    ctx.beginPath();
    ctx.moveTo(safe.x + safe.w / 2, safe.y);
    ctx.lineTo(safe.x + safe.w / 2, safe.y + safe.h);
    ctx.stroke();
    ctx.restore();

    const footerH = Math.round(Math.min(w, h) * 0.075);
    const artMaxW = safe.w * 0.84;
    const artMaxH = Math.max(80, safe.h * 0.82 - footerH);
    const fit = Math.min(artMaxW / srcW, artMaxH / srcH) * Math.min(1.15, Math.max(0.75, zoom));
    const dw = srcW * fit;
    const dh = srcH * fit;
    const dx = safe.x + (safe.w - dw) / 2 + offsetX * w * 0.22;
    const dy = safe.y + (safe.h - footerH - dh) / 2 + offsetY * h * 0.22;

    // Gallery print shadow
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.68)";
    ctx.shadowBlur = Math.round(Math.min(w, h) * 0.045);
    ctx.shadowOffsetY = Math.round(Math.min(w, h) * 0.02);
    ctx.fillStyle = "#111";
    ctx.fillRect(dx, dy, dw, dh);
    ctx.restore();

    drawCrispImage(ctx, sourceImage, dx, dy, dw, dh, highQuality);

    // Crisp hairline matte frame
    ctx.strokeStyle = rgba(palette.light, 0.25);
    ctx.lineWidth = Math.max(1.2, Math.min(w, h) * 0.0012);
    ctx.strokeRect(dx, dy, dw, dh);

    // Editorial metadata & extracted 5-color palette bar
    const metaY = Math.min(safe.y + safe.h - footerH * 0.55, dy + dh + footerH * 0.42);
    const titleSize = Math.max(13, Math.round(Math.min(w, h) * 0.017));
    const subSize = Math.max(10, Math.round(titleSize * 0.68));

    ctx.save();
    ctx.fillStyle = palette.light;
    ctx.font = `700 ${titleSize}px 'Syne', 'Inter', sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(String(title || "ARCHIVE").toUpperCase(), dx, metaY - subSize * 0.55);

    ctx.fillStyle = rgba(palette.light, 0.58);
    ctx.font = `500 ${subSize}px 'JetBrains Mono', monospace`;
    ctx.fillText(
      `${String(subtitle || device.name).toUpperCase()}  •  ${device.resolutionLabel}`,
      dx,
      metaY + subSize * 0.85
    );

    // 5 extracted color swatches right-aligned
    const swSize = Math.max(12, Math.round(titleSize * 0.95));
    const swGap = Math.round(swSize * 0.35);
    const swatches = palette.swatches || [];
    const totalSwW = swatches.length * swSize + Math.max(0, swatches.length - 1) * swGap;
    let sx = dx + dw - totalSwW;
    for (const hex of swatches) {
      ctx.fillStyle = hex;
      drawRoundedRectPath(ctx, sx, metaY - swSize / 2, swSize, swSize, Math.round(swSize * 0.22));
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 1;
      ctx.stroke();
      sx += swSize + swGap;
    }
    ctx.restore();
  }

  /* ── STYLE 6: Y2K POSTERLAB (Chrome Title + Barcode + Cutout/Hero) ──────── */
  else if (style === "y2k-posterlab") {
    drawSpatialMeshBackdrop(ctx, w, h, palette, seed + 2);

    // Subtle distressed architectural slash lines (PosterLab signature)
    ctx.save();
    ctx.strokeStyle = rgba(palette.light, 0.1);
    ctx.lineWidth = Math.max(1.2, Math.min(w, h) * 0.0014);
    ctx.beginPath();
    ctx.moveTo(w * 0.22, 0);
    ctx.lineTo(w * 0.08, h);
    ctx.moveTo(w * 0.78, 0);
    ctx.lineTo(w * 0.92, h);
    ctx.moveTo(0, safe.y + safe.h * 0.5);
    ctx.lineTo(w, safe.y + safe.h * 0.5);
    ctx.stroke();
    ctx.restore();

    // Big 3D Chrome Wordmark behind subject in upper safe zone
    const chromeW = safe.w * 0.88;
    const chromeH = Math.min(safe.h * 0.32, chromeW * 0.32);
    ctx.save();
    ctx.translate(safe.x + (safe.w - chromeW) / 2, safe.y + safe.h * 0.04);
    drawChromeText(
      ctx,
      {
        text: title || "POSTERLAB",
        width: chromeW,
        height: chromeH,
        accent: palette.vibrant,
        skew: -0.18,
        glint: true,
      },
      { accent: palette.vibrant }
    );
    ctx.restore();

    // Hero subject (AI cutout floats over chrome type; raw photo sits framed with acid border)
    const activeImg = cutoutImage && useCutout ? cutoutImage : sourceImage;
    const maxW = safe.w * 0.78;
    const maxH = safe.h * 0.76;
    const fit = Math.min(maxW / srcW, maxH / srcH) * zoom;
    const dw = srcW * fit;
    const dh = srcH * fit;
    const dx = safe.x + (safe.w - dw) / 2 + offsetX * w * 0.3;
    const dy = safe.y + safe.h - dh - safe.h * 0.04 + offsetY * h * 0.3;

    if (cutoutImage && useCutout) {
      ctx.save();
      ctx.shadowColor = rgba(palette.vibrant, 0.55);
      ctx.shadowBlur = Math.round(Math.min(w, h) * 0.04);
      drawCrispImage(ctx, activeImg, dx, dy, dw, dh, highQuality);
      ctx.restore();
      depthPlacement = { img: cutoutImage, x: dx, y: dy, w: dw, h: dh };
    } else {
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.65)";
      ctx.shadowBlur = Math.round(Math.min(w, h) * 0.04);
      drawCrispImage(ctx, sourceImage, dx, dy, dw, dh, highQuality);
      ctx.strokeStyle = palette.vibrant;
      ctx.lineWidth = Math.max(3, Math.min(w, h) * 0.004);
      ctx.strokeRect(dx, dy, dw, dh);
      ctx.restore();
    }

    // Scannable Code 128 barcode + spec badge tucked into safe corner
    const bcW = Math.max(96, Math.round(Math.min(w, h) * 0.16));
    const bcH = Math.max(22, Math.round(bcW * 0.24));
    const bcX = safe.x + safe.w - bcW - Math.round(safe.w * 0.02);
    const bcY = safe.y + safe.h - bcH - Math.round(safe.h * 0.02);
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    drawRoundedRectPath(ctx, bcX - 8, bcY - 8, bcW + 16, bcH + 16, 6);
    ctx.fill();
    drawBarcode(ctx, `${title || "PLAB"}-${device.width}`, bcX, bcY, bcW, bcH, "#09090b");
    ctx.restore();

    drawVignette(ctx, w, h, vignette);
  }

  /* ── Post-Processing: Pro Color LUT + Adaptive Sharpness + Anti-Banding ─── */
  applyProEnhancement(canvas, {
    lut,
    sharpness: homeScreenBlur ? 0 : sharpness,
    grain,
    dither,
  });

  /* ── Optional Matched Home Screen Companion (silky blur + icon legibility) ─ */
  if (homeScreenBlur) {
    const blurred = document.createElement("canvas");
    blurred.width = w;
    blurred.height = h;
    const bctx = blurred.getContext("2d");
    const blurPx = Math.max(18, Math.round(Math.min(w, h) * 0.028));
    bctx.filter = `blur(${blurPx}px) saturate(1.18) brightness(0.76)`;
    bctx.drawImage(canvas, -blurPx, -blurPx, w + blurPx * 2, h + blurPx * 2);
    bctx.filter = "none";
    ctx.drawImage(blurred, 0, 0);
  }

  // Optional depth foreground layer for live iOS Lock Screen clock overlap preview
  let depthLayerUrl = null;
  if (!highQuality && !homeScreenBlur && depthPlacement && device.category === "phone") {
    const fg = document.createElement("canvas");
    fg.width = w;
    fg.height = h;
    const fctx = fg.getContext("2d");
    fctx.drawImage(
      depthPlacement.img,
      depthPlacement.x,
      depthPlacement.y,
      depthPlacement.w,
      depthPlacement.h
    );
    depthLayerUrl = fg.toDataURL("image/png");
  }

  return { canvas, depthLayerUrl };
}
