/* Browser-native AI Analysis, Neural Background Cutout, Dominant Palette
   Extraction, Saliency Focal-Point Detection, Progressive 4K/5K Upscaling,
   Color LUT Grading & Anti-Banding Sharpening Engine.
   Runs 100% client-side in the browser (GitHub Pages compatible, zero server). */

function clamp(v, min = 0, max = 255) {
  return v < min ? min : v > max ? max : v;
}

export function rgbToHex(r, g, b) {
  return (
    "#" +
    [clamp(Math.round(r)), clamp(Math.round(g)), clamp(Math.round(b))]
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("")
  );
}

export function hexToRgb(hex) {
  const clean = String(hex || "#111111").replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0");
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return [h, s, l];
}

function hslToRgb(h, s, l) {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p, q, t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/* ── 1. K-Means Dominant Palette Extractor ─────────────────────────────────── */
export function extractPalette(img) {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  const pixels = [];
  for (let i = 0; i < data.length; i += 8) {
    if (data[i + 3] < 128) continue;
    pixels.push([data[i], data[i + 1], data[i + 2]]);
  }

  if (pixels.length === 0) {
    return {
      deep: "#0b0f1c",
      mid: "#1e293b",
      vibrant: "#38bdf8",
      secondary: "#a855f7",
      light: "#e2e8f0",
      swatches: ["#0b0f1c", "#1e293b", "#38bdf8", "#a855f7", "#e2e8f0"],
    };
  }

  // Deterministic k-means++ style initialization across sample indices
  const k = 6;
  const centroids = [];
  for (let i = 0; i < k; i++) {
    const idx = Math.floor(((i + 0.5) / k) * pixels.length);
    centroids.push([...pixels[idx]]);
  }

  for (let iter = 0; iter < 8; iter++) {
    const sums = Array.from({ length: k }, () => [0, 0, 0, 0]);
    for (let p = 0; p < pixels.length; p++) {
      const [r, g, b] = pixels[p];
      let best = 0;
      let bestDist = Infinity;
      for (let j = 0; j < k; j++) {
        const dr = r - centroids[j][0];
        const dg = g - centroids[j][1];
        const db = b - centroids[j][2];
        const d = dr * dr + dg * dg + db * db;
        if (d < bestDist) {
          bestDist = d;
          best = j;
        }
      }
      sums[best][0] += r;
      sums[best][1] += g;
      sums[best][2] += b;
      sums[best][3] += 1;
    }
    for (let j = 0; j < k; j++) {
      if (sums[j][3] > 0) {
        centroids[j][0] = sums[j][0] / sums[j][3];
        centroids[j][1] = sums[j][1] / sums[j][3];
        centroids[j][2] = sums[j][2] / sums[j][3];
      }
    }
  }

  const enriched = centroids.map(([r, g, b]) => {
    const [h, s, l] = rgbToHsl(r, g, b);
    const score = s * (1 - Math.abs(l - 0.52) * 1.4);
    return { r, g, b, h, s, l, score, hex: rgbToHex(r, g, b) };
  });

  const byLum = [...enriched].sort((a, b) => a.l - b.l);
  const byVivid = [...enriched].sort((a, b) => b.score - a.score);

  // Ensure deep backdrop is genuinely dark & rich for OLED wallpaper look
  const dBase = byLum[0];
  const [dr, dg, db] = hslToRgb(dBase.h, Math.min(0.65, dBase.s + 0.12), Math.min(0.11, Math.max(0.04, dBase.l * 0.45)));
  const deep = rgbToHex(dr, dg, db);

  const mBase = byLum[Math.floor(byLum.length / 2)];
  const [mr, mg, mb] = hslToRgb(mBase.h, Math.min(0.7, mBase.s + 0.1), Math.min(0.28, Math.max(0.14, mBase.l * 0.7)));
  const mid = rgbToHex(mr, mg, mb);

  const v1 = byVivid[0];
  const [vr, vg, vb] = hslToRgb(v1.h, Math.max(0.55, Math.min(0.95, v1.s * 1.25)), Math.max(0.45, Math.min(0.64, v1.l)));
  const vibrant = rgbToHex(vr, vg, vb);

  // Pick a second vibrant color with hue distance when possible
  const v2 =
    byVivid.find((c) => {
      const dh = Math.min(Math.abs(c.h - v1.h), 1 - Math.abs(c.h - v1.h));
      return dh > 0.1;
    }) || byVivid[1] || v1;
  const [sr, sg, sb] = hslToRgb(v2.h, Math.max(0.45, Math.min(0.9, v2.s * 1.2)), Math.max(0.42, Math.min(0.62, v2.l)));
  const secondary = rgbToHex(sr, sg, sb);

  const lBase = byLum[byLum.length - 1];
  const [lr, lg, lb] = hslToRgb(lBase.h, Math.min(0.4, lBase.s), Math.max(0.84, lBase.l));
  const light = rgbToHex(lr, lg, lb);

  return {
    deep,
    mid,
    vibrant,
    secondary,
    light,
    swatches: [deep, mid, vibrant, secondary, light],
  };
}

/* ── 2. Smart Saliency & Subject Bounding Box Detector ────────────────────── */
export function detectFocalPoint(img, cutoutImg = null) {
  const size = 96;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d", { willReadFrequently: true });

  // If we have an AI cutout, compute exact tight subject bounds from alpha
  if (cutoutImg) {
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(cutoutImg, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);
    let minX = size;
    let minY = size;
    let maxX = 0;
    let maxY = 0;
    let sumX = 0;
    let sumY = 0;
    let totalW = 0;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const a = data[(y * size + x) * 4 + 3];
        if (a > 72) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          const w = a / 255;
          sumX += x * w;
          sumY += y * w;
          totalW += w;
        }
      }
    }
    if (totalW > 20) {
      return {
        cx: sumX / totalW / size,
        cy: sumY / totalW / size,
        bbox: {
          x: minX / size,
          y: minY / size,
          w: Math.max(0.1, (maxX - minX) / size),
          h: Math.max(0.1, (maxY - minY) / size),
        },
        source: "ai-cutout",
      };
    }
  }

  // Fast Sobel edge + saturation saliency map (instantaneous)
  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);
  const lum = new Float32Array(size * size);
  const sat = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    sat[i] = mx > 0 ? (mx - mn) / mx : 0;
  }

  let sumX = 0;
  let sumY = 0;
  let total = 0;
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      const idx = y * size + x;
      const gx =
        -lum[idx - size - 1] +
        lum[idx - size + 1] -
        2 * lum[idx - 1] +
        2 * lum[idx + 1] -
        lum[idx + size - 1] +
        lum[idx + size + 1];
      const gy =
        -lum[idx - size - 1] -
        2 * lum[idx - size] -
        lum[idx - size + 1] +
        lum[idx + size - 1] +
        2 * lum[idx + size] +
        lum[idx + size + 1];
      const edge = Math.min(1, Math.hypot(gx, gy) / 360);
      // Gentle upper-center portrait/subject photography prior
      const dx = (x / size - 0.5) * 1.4;
      const dy = (y / size - 0.44) * 1.4;
      const prior = Math.exp(-(dx * dx + dy * dy));
      const weight = (edge * 0.72 + sat[idx] * 0.28) * (0.35 + 0.65 * prior);
      sumX += x * weight;
      sumY += y * weight;
      total += weight;
    }
  }

  const cx = total > 0 ? clamp(sumX / total / size, 0.2, 0.8) : 0.5;
  const cy = total > 0 ? clamp(sumY / total / size, 0.2, 0.75) : 0.45;
  return {
    cx,
    cy,
    bbox: { x: Math.max(0, cx - 0.28), y: Math.max(0, cy - 0.32), w: 0.56, h: 0.64 },
    source: "saliency",
  };
}

/* ── 3. Real In-Browser Neural AI Subject Cutout (with fast offline fallback) ─ */
function fastEdgeCutoutFallback(img, tolerance = 42) {
  const maxDim = 1400;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // Sample border palette
  const seeds = [];
  const stepX = Math.max(1, Math.floor(w / 18));
  const stepY = Math.max(1, Math.floor(h / 18));
  for (let x = 0; x < w; x += stepX) {
    seeds.push([x, 0], [x, h - 1]);
  }
  for (let y = 0; y < h; y += stepY) {
    seeds.push([0, y], [w - 1, y]);
  }

  const bgColors = seeds.map(([sx, sy]) => {
    const idx = (sy * w + sx) * 4;
    return [d[idx], d[idx + 1], d[idx + 2]];
  });

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  const tolSq = tolerance * tolerance * 3;

  const isBg = (pIdx) => {
    const r = d[pIdx * 4];
    const g = d[pIdx * 4 + 1];
    const b = d[pIdx * 4 + 2];
    for (let i = 0; i < bgColors.length; i += 3) {
      const dr = r - bgColors[i][0];
      const dg = g - bgColors[i][1];
      const db = b - bgColors[i][2];
      if (dr * dr + dg * dg + db * db <= tolSq) return true;
    }
    return false;
  };

  for (const [sx, sy] of seeds) {
    const p = sy * w + sx;
    if (!visited[p]) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  }

  while (head < tail) {
    const p = queue[head++];
    d[p * 4 + 3] = 0;
    const x = p % w;
    const y = (p - x) / w;
    const neighbors = [
      x > 0 ? p - 1 : -1,
      x < w - 1 ? p + 1 : -1,
      y > 0 ? p - w : -1,
      y < h - 1 ? p + w : -1,
    ];
    for (const n of neighbors) {
      if (n >= 0 && !visited[n] && isBg(n)) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
  }

  // Soft 1px alpha feather on boundary
  const alphaCopy = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) alphaCopy[i] = d[i * 4 + 3];
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (alphaCopy[p] > 0) {
        const avg =
          (alphaCopy[p] * 4 +
            alphaCopy[p - 1] +
            alphaCopy[p + 1] +
            alphaCopy[p - w] +
            alphaCopy[p + w]) /
          8;
        d[p * 4 + 3] = Math.round(avg);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return c.toDataURL("image/png");
}

export async function runAiBackgroundRemoval(sourceDataUrl, onProgress = () => {}) {
  try {
    onProgress({ phase: "Loading neural segmentation model…", pct: 8 });
    const mod = await import("@imgly/background-removal");
    const removeBackground = mod.removeBackground || mod.default;
    if (typeof removeBackground !== "function") {
      throw new Error("removeBackground export unavailable");
    }

    const res = await fetch(sourceDataUrl);
    const blob = await res.blob();

    const cutoutBlob = await removeBackground(blob, {
      model: "isnet_fp16",
      output: { format: "image/png", quality: 1 },
      progress: (key, current, total) => {
        if (total > 0) {
          const pct = Math.min(96, Math.max(10, Math.round((current / total) * 100)));
          const label = String(key || "").includes("fetch")
            ? `Downloading AI model (${pct}%)…`
            : `Segmenting subject (${pct}%)…`;
          onProgress({ phase: label, pct });
        }
      },
    });

    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(cutoutBlob);
    });
    const image = await loadImage(dataUrl);
    onProgress({ phase: "AI cutout ready", pct: 100 });
    return { dataUrl, image, engine: "neural" };
  } catch (err) {
    console.warn("[PosterLab AI] Neural model fallback to fast edge cutout:", err?.message || err);
    onProgress({ phase: "Using instant edge cutout…", pct: 75 });
    const img = await loadImage(sourceDataUrl);
    const dataUrl = fastEdgeCutoutFallback(img, 46);
    const image = await loadImage(dataUrl);
    onProgress({ phase: "Cutout ready (fast mode)", pct: 100 });
    return { dataUrl, image, engine: "fast-edge" };
  }
}

/* ── 4. Progressive Multi-Step 4K/5K Upscaler ─────────────────────────────── */
export function progressiveScaleCanvas(sourceImg, targetW, targetH) {
  const tw = Math.max(1, Math.round(targetW));
  const th = Math.max(1, Math.round(targetH));
  const sw = sourceImg.naturalWidth || sourceImg.width;
  const sh = sourceImg.naturalHeight || sourceImg.height;

  // Only multi-step if scaling up significantly (> 1.45x) or down sharply (< 0.5x)
  const ratio = Math.max(tw / sw, th / sh);
  if (ratio <= 1.45 && ratio >= 0.5) {
    const out = document.createElement("canvas");
    out.width = tw;
    out.height = th;
    const ctx = out.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(sourceImg, 0, 0, tw, th);
    return out;
  }

  let curr = document.createElement("canvas");
  curr.width = sw;
  curr.height = sh;
  curr.getContext("2d").drawImage(sourceImg, 0, 0);

  let cw = sw;
  let ch = sh;
  let guard = 0;

  while ((cw !== tw || ch !== th) && guard < 8) {
    guard++;
    const nextW =
      cw < tw
        ? Math.min(tw, Math.round(cw * 1.55))
        : Math.max(tw, Math.round(cw * 0.65));
    const nextH =
      ch < th
        ? Math.min(th, Math.round(ch * 1.55))
        : Math.max(th, Math.round(ch * 0.65));

    const next = document.createElement("canvas");
    next.width = nextW;
    next.height = nextH;
    const nctx = next.getContext("2d");
    nctx.imageSmoothingEnabled = true;
    nctx.imageSmoothingQuality = "high";
    nctx.drawImage(curr, 0, 0, cw, ch, 0, 0, nextW, nextH);
    curr = next;
    cw = nextW;
    ch = nextH;
  }
  return curr;
}

/* ── 5. Color LUT Grading + Adaptive Unsharp Mask + Anti-Banding Dithering ── */
function gradePixel(r, g, b, lutId) {
  if (lutId === "pro") {
    // Subtle micro-contrast S-curve & crisp shadow depth
    const contrast = 1.05;
    return [
      clamp((r - 128) * contrast + 128),
      clamp((g - 128) * contrast + 128),
      clamp((b - 128) * contrast + 128),
    ];
  }

  const lum = 0.299 * r + 0.587 * g + 0.114 * b;

  if (lutId === "apple-vivid") {
    const sat = 1.24;
    const nr = clamp(lum + (r - lum) * sat);
    const ng = clamp(lum + (g - lum) * sat);
    const nb = clamp(lum + (b - lum) * sat);
    return [
      clamp((nr - 128) * 1.09 + 130),
      clamp((ng - 128) * 1.09 + 130),
      clamp((nb - 128) * 1.11 + 131),
    ];
  }

  if (lutId === "kodak-portra") {
    // Warm golden highlights, creamy lifted shadows, gentle peach skin tones
    const nr = clamp(r * 1.06 + 8);
    const ng = clamp(g * 1.02 + 4);
    const nb = clamp(b * 0.91 + 10);
    const l2 = 0.299 * nr + 0.587 * ng + 0.114 * nb;
    return [
      clamp(l2 + (nr - l2) * 1.08),
      clamp(l2 + (ng - l2) * 1.06),
      clamp(l2 + (nb - l2) * 0.96),
    ];
  }

  if (lutId === "tokyo-neon") {
    // Deep indigo shadows, punchy cyan/magenta highlights
    const t = lum / 255;
    const nr = clamp(r * (0.94 + t * 0.24) + (1 - t) * 14);
    const ng = clamp(g * (0.9 + t * 0.16) + t * 8);
    const nb = clamp(b * 1.14 + (1 - t) * 24);
    return [
      clamp((nr - 128) * 1.16 + 126),
      clamp((ng - 128) * 1.14 + 126),
      clamp((nb - 128) * 1.18 + 130),
    ];
  }

  if (lutId === "teal-orange") {
    // Hollywood shadow-teal / highlight-amber split tone
    const t = lum / 255;
    const nr = clamp(r + t * 24 - (1 - t) * 14);
    const ng = clamp(g + (1 - t) * 8 + t * 4);
    const nb = clamp(b + (1 - t) * 26 - t * 18);
    return [
      clamp((nr - 128) * 1.14 + 128),
      clamp((ng - 128) * 1.12 + 128),
      clamp((nb - 128) * 1.12 + 128),
    ];
  }

  if (lutId === "editorial-noir") {
    // High-contrast silver gelatin monochrome with subtle cool tint
    const c = clamp((lum - 128) * 1.32 + 126);
    return [clamp(c * 0.98), clamp(c * 0.99), clamp(c * 1.03)];
  }

  if (lutId === "obsidian-matte") {
    // Crushed slate-blue lows, lifted matte black floor (14), cool silver mids
    const nr = clamp(14 + r * 0.88);
    const ng = clamp(15 + g * 0.89);
    const nb = clamp(22 + b * 0.94);
    const l2 = 0.299 * nr + 0.587 * ng + 0.114 * nb;
    return [
      clamp(l2 + (nr - l2) * 0.86),
      clamp(l2 + (ng - l2) * 0.88),
      clamp(l2 + (nb - l2) * 0.95),
    ];
  }

  return [r, g, b];
}

export function applyProEnhancement(
  canvas,
  { lut = "pro", sharpness = 38, grain = 10, dither = true } = {}
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // Optional unsharp mask reference blur buffer
  let blurData = null;
  const sharpAmt = Math.max(0, Math.min(1.35, (sharpness / 100) * 1.25));
  if (sharpAmt > 0.02) {
    const blurCanvas = document.createElement("canvas");
    blurCanvas.width = w;
    blurCanvas.height = h;
    const bctx = blurCanvas.getContext("2d", { willReadFrequently: true });
    bctx.filter = `blur(${Math.max(1, Math.round(Math.min(w, h) / 900))}px)`;
    bctx.drawImage(canvas, 0, 0);
    blurData = bctx.getImageData(0, 0, w, h).data;
  }

  const grainAmp = (grain / 100) * 16;
  const ditherAmp = dither ? 1.5 : 0;

  // Fast deterministic PRNG (xorshift32) for clean organic grain & dithering
  let rng = 0x9e3779b9 ^ (w * 31 + h * 17);
  const nextRand = () => {
    rng ^= rng << 13;
    rng ^= rng >>> 17;
    rng ^= rng << 5;
    return (rng >>> 0) / 4294967295;
  };

  for (let i = 0; i < d.length; i += 4) {
    let r = d[i];
    let g = d[i + 1];
    let b = d[i + 2];

    // 1. Adaptive Unsharp Mask (with threshold to prevent amplifying flat noise)
    if (blurData) {
      const dr = r - blurData[i];
      const dg = g - blurData[i + 1];
      const db = b - blurData[i + 2];
      const edgeMag = Math.abs(dr) + Math.abs(dg) + Math.abs(db);
      if (edgeMag > 9) {
        r = clamp(r + dr * sharpAmt);
        g = clamp(g + dg * sharpAmt);
        b = clamp(b + db * sharpAmt);
      }
    }

    // 2. Pro Color LUT Grading
    [r, g, b] = gradePixel(r, g, b, lut);

    // 3. Anti-banding triangular dither + subtle 35mm monochrome grain
    if (grainAmp > 0.1 || ditherAmp > 0) {
      const tri = nextRand() - nextRand(); // [-1, 1] triangular PDF
      const delta = tri * (grainAmp + ditherAmp);
      r = clamp(r + delta);
      g = clamp(g + delta);
      b = clamp(b + delta);
    }

    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}
