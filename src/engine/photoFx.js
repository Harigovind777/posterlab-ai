/* Photo loading, client-side background cutout, masks, and artistic filters.
   Includes stylized built-in demo artwork so the studio opens gallery-ready. */

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hexToRgb(hex) {
  const clean = (hex || "#d61f26").replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const num = parseInt(full, 16) || 0xd61f26;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/* ── Procedural starter demo visuals (replaced the instant the user uploads a photo) */
const demoCache = new Map();

export function getDemoImage(kind = "hero", accent = "#d61f26") {
  const key = `${kind}:${accent}`;
  if (demoCache.has(key)) return demoCache.get(key);

  const c = document.createElement("canvas");
  c.width = 760;
  c.height = 920;
  const ctx = c.getContext("2d");
  const [ar, ag, ab] = hexToRgb(accent);

  if (kind === "hero") {
    // High-fashion athletic silhouette in vivid jersey with Y2K visor shades
    ctx.clearRect(0, 0, c.width, c.height);

    // Subtle rim glow behind figure
    const glow = ctx.createRadialGradient(380, 420, 40, 380, 460, 360);
    glow.addColorStop(0, `rgba(${ar},${ag},${ab},0.20)`);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, c.width, c.height);

    // Shoulders & athletic jersey (accent color with dramatic shading)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(45, 920);
    ctx.quadraticCurveTo(75, 620, 215, 565);
    ctx.lineTo(295, 520);
    ctx.lineTo(465, 520);
    ctx.lineTo(545, 565);
    ctx.quadraticCurveTo(685, 620, 715, 920);
    ctx.closePath();
    const jersey = ctx.createLinearGradient(120, 520, 640, 920);
    jersey.addColorStop(0, `rgb(${Math.min(255, ar + 30)},${Math.min(255, ag + 20)},${Math.min(255, ab + 20)})`);
    jersey.addColorStop(0.5, accent);
    jersey.addColorStop(1, `rgb(${Math.max(0, ar - 85)},${Math.max(0, ag - 60)},${Math.max(0, ab - 60)})`);
    ctx.fillStyle = jersey;
    ctx.fill();

    // Jersey collar & shoulder piping
    ctx.strokeStyle = "#f5f5f5";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(285, 525);
    ctx.quadraticCurveTo(380, 610, 475, 525);
    ctx.stroke();

    // Jersey shadow creases
    ctx.strokeStyle = "rgba(0,0,0,0.34)";
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(205, 600);
    ctx.quadraticCurveTo(235, 760, 220, 920);
    ctx.moveTo(555, 600);
    ctx.quadraticCurveTo(525, 760, 540, 920);
    ctx.stroke();

    // Lanyard ribbon hanging on jersey
    ctx.fillStyle = "#111111";
    ctx.beginPath();
    ctx.moveTo(295, 535);
    ctx.lineTo(328, 535);
    ctx.lineTo(378, 920);
    ctx.lineTo(342, 920);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(465, 535);
    ctx.lineTo(432, 535);
    ctx.lineTo(386, 920);
    ctx.lineTo(422, 920);
    ctx.closePath();
    ctx.fill();

    // Chest graphic block
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = "900 58px 'Archivo Black', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("07", 485, 725);
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 3;
    ctx.strokeRect(270, 790, 220, 90);
    ctx.font = "800 40px 'Syne', sans-serif";
    ctx.fillText("ICON", 380, 850);
    ctx.restore();

    // Neck
    const neck = ctx.createLinearGradient(320, 420, 440, 560);
    neck.addColorStop(0, "#d29972");
    neck.addColorStop(0.55, "#b3744f");
    neck.addColorStop(1, "#7c492d");
    ctx.fillStyle = neck;
    ctx.beginPath();
    ctx.moveTo(320, 430);
    ctx.lineTo(440, 430);
    ctx.lineTo(462, 545);
    ctx.quadraticCurveTo(380, 588, 298, 545);
    ctx.closePath();
    ctx.fill();

    // Sculpted head & jawline
    const face = ctx.createLinearGradient(255, 160, 505, 480);
    face.addColorStop(0, "#e9b995");
    face.addColorStop(0.5, "#c98b63");
    face.addColorStop(1, "#7d4a2e");
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.moveTo(266, 250);
    ctx.quadraticCurveTo(255, 130, 380, 125);
    ctx.quadraticCurveTo(505, 130, 494, 250);
    ctx.quadraticCurveTo(492, 375, 442, 445);
    ctx.quadraticCurveTo(380, 495, 318, 445);
    ctx.quadraticCurveTo(268, 375, 266, 250);
    ctx.closePath();
    ctx.fill();

    // Textured dark hair
    ctx.fillStyle = "#161414";
    ctx.beginPath();
    ctx.moveTo(260, 255);
    ctx.quadraticCurveTo(240, 145, 305, 95);
    ctx.quadraticCurveTo(380, 62, 455, 95);
    ctx.quadraticCurveTo(520, 145, 500, 255);
    ctx.quadraticCurveTo(488, 185, 440, 162);
    ctx.quadraticCurveTo(380, 145, 320, 162);
    ctx.quadraticCurveTo(272, 185, 260, 255);
    ctx.closePath();
    ctx.fill();

    // Metallic Y2K wrap-around shades
    ctx.save();
    ctx.translate(380, 286);
    ctx.rotate(-0.04);
    const frame = ctx.createLinearGradient(-135, -36, 135, 36);
    frame.addColorStop(0, "#f5f7fa");
    frame.addColorStop(0.3, "#7f8690");
    frame.addColorStop(0.55, "#ffffff");
    frame.addColorStop(0.8, "#3e4249");
    frame.addColorStop(1, "#d5dbe3");
    ctx.fillStyle = frame;
    ctx.beginPath();
    ctx.roundRect(-122, -36, 244, 68, 30);
    ctx.fill();

    // Lenses
    ctx.fillStyle = "#090a0d";
    ctx.beginPath();
    ctx.roundRect(-108, -24, 98, 44, 18);
    ctx.roundRect(10, -24, 98, 44, 18);
    ctx.fill();

    // Chrome lens reflection streaks
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.beginPath();
    ctx.moveTo(-92, -20);
    ctx.lineTo(-65, -20);
    ctx.lineTo(-82, 16);
    ctx.lineTo(-102, 16);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(26, -20);
    ctx.lineTo(54, -20);
    ctx.lineTo(36, 16);
    ctx.lineTo(16, 16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Nose & chrome grill smile accent
    ctx.fillStyle = "rgba(65,30,15,0.38)";
    ctx.beginPath();
    ctx.moveTo(380, 318);
    ctx.lineTo(395, 368);
    ctx.lineTo(366, 368);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#e5e9f0";
    ctx.strokeStyle = "#2b2f36";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(344, 392, 72, 24, 9);
    ctx.fill();
    ctx.stroke();
    for (let x = 356; x < 412; x += 11) {
      ctx.beginPath();
      ctx.moveTo(x, 393);
      ctx.lineTo(x, 415);
      ctx.stroke();
    }

    // Subtle prompt tag at bottom so user knows they can drop their own photo
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.font = "600 18px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText("UPLOAD YOUR HERO PHOTO", 380, 898);
  } else if (kind === "portrait-bw") {
    // High-contrast dramatic monochrome side portrait
    const bg = ctx.createLinearGradient(0, 0, c.width, c.height);
    bg.addColorStop(0, "#1d1d1d");
    bg.addColorStop(1, "#080808");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);

    // Dramatic angled rim light
    const light = ctx.createRadialGradient(290, 310, 20, 380, 420, 420);
    light.addColorStop(0, "#f2f2f2");
    light.addColorStop(0.45, "#888888");
    light.addColorStop(1, "#0e0e0e");
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.ellipse(390, 410, 225, 290, -0.18, 0, Math.PI * 2);
    ctx.fill();

    // Futuristic shades silhouette
    ctx.save();
    ctx.translate(370, 360);
    ctx.rotate(-0.18);
    ctx.fillStyle = "#080808";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(-165, -48, 330, 96, 44);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Editorial grit noise
    const rng = mulberry32(4242);
    for (let i = 0; i < 6000; i++) {
      const gx = rng() * c.width;
      const gy = rng() * c.height;
      const v = rng() > 0.5 ? 255 : 0;
      ctx.fillStyle = `rgba(${v},${v},${v},0.12)`;
      ctx.fillRect(gx, gy, 2, 2);
    }
  } else {
    // Filmstrip snapshot frames (snap-1, snap-2, snap-3)
    const idx = kind === "snap-1" ? 1 : kind === "snap-2" ? 2 : 3;
    const bg = ctx.createLinearGradient(0, 0, c.width, c.height);
    bg.addColorStop(0, "#242424");
    bg.addColorStop(1, "#070707");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);

    // Spotlight + stylized athletic action silhouette
    const spot = ctx.createRadialGradient(380, 240, 20, 380, 380, 440);
    spot.addColorStop(0, "rgba(255,255,255,0.48)");
    spot.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.fillStyle = "#d9d9d9";
    if (idx === 1) {
      // Back jersey #7 silhouette
      ctx.beginPath();
      ctx.arc(380, 220, 95, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(145, 340, 470, 580, 90);
      ctx.fill();
      ctx.fillStyle = "#111";
      ctx.font = "900 220px 'Archivo Black', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("7", 380, 660);
    } else if (idx === 2) {
      // Close-up profile
      ctx.beginPath();
      ctx.arc(380, 340, 175, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(180, 520, 400, 400, 120);
      ctx.fill();
    } else {
      // Celebration arms-out silhouette
      ctx.beginPath();
      ctx.arc(380, 250, 82, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 90;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#d9d9d9";
      ctx.beginPath();
      ctx.moveTo(85, 470);
      ctx.lineTo(380, 420);
      ctx.lineTo(675, 470);
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(255, 380, 250, 540, 40);
      ctx.fill();
    }
  }

  demoCache.set(key, c);
  return c;
}

/* ── Loaded user image cache (dataURL / objectURL -> HTMLImageElement) */
const imgCache = new Map();

export function loadImageAsync(src, onLoad) {
  if (!src) return null;
  const cached = imgCache.get(src);
  if (cached) {
    if (cached.complete && cached.naturalWidth > 0) return cached;
    return null;
  }
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    if (onLoad) onLoad();
  };
  img.src = src;
  imgCache.set(src, img);
  return null;
}

/* ── Offscreen processed photo cache (cutout + filter + mask) */
const fxCache = new Map();
const MAX_FX_CACHE = 48;

export function getProcessedPhoto(sourceImg, opts) {
  const {
    idKey = "img",
    targetW = 600,
    targetH = 600,
    filter = "vivid",
    mask = "none",
    cutout = false,
    cutoutTolerance = 36,
    cutoutFeather = 18,
    accent = "#d61f26",
    contrast = 1.0,
    seed = 11,
  } = opts;

  const w = Math.max(64, Math.min(1200, Math.round(targetW)));
  const h = Math.max(64, Math.min(1200, Math.round(targetH)));
  const cacheKey = `${idKey}|${w}x${h}|${filter}|${mask}|${cutout}|${cutoutTolerance}|${cutoutFeather}|${accent}|${contrast.toFixed(2)}|${seed}`;
  if (fxCache.has(cacheKey)) return fxCache.get(cacheKey);

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  // Cover-fit draw of source image
  const sw = sourceImg.naturalWidth || sourceImg.width;
  const sh = sourceImg.naturalHeight || sourceImg.height;
  const scale = Math.max(w / sw, h / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  const dx = (w - dw) / 2;
  const dy = (h - dh) / 2;
  ctx.drawImage(sourceImg, dx, dy, dw, dh);

  const needsPixels = cutout || filter !== "raw" || mask === "torn";
  if (needsPixels) {
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    // 1. Optional corner-sampled flood-fill background cutout
    if (cutout) {
      applyEdgeFloodCutout(data, w, h, cutoutTolerance, cutoutFeather);
    }

    // 2. Artistic filter pass
    const [ar, ag, ab] = hexToRgb(accent);
    if (filter === "bw-grit") {
      const rng = mulberry32(seed + 77);
      const cFactor = 1.48 * contrast;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] === 0) continue;
        let lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        lum = (lum - 128) * cFactor + 128 + (rng() - 0.5) * 32;
        lum = Math.max(0, Math.min(255, lum));
        data[i] = data[i + 1] = data[i + 2] = lum;
      }
    } else if (filter === "halftone") {
      const cell = Math.max(4, Math.round(Math.min(w, h) / 72));
      for (let py = 0; py < h; py++) {
        for (let px = 0; px < w; px++) {
          const i = (py * w + px) * 4;
          if (data[i + 3] === 0) continue;
          const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
          const gx = (px % cell) / cell - 0.5;
          const gy = (py % cell) / cell - 0.5;
          const dist = Math.hypot(gx, gy) * 1.45;
          const v = dist < (1 - lum * 0.92) * 0.78 ? 16 : 244;
          data[i] = data[i + 1] = data[i + 2] = v;
        }
      }
    } else if (filter === "duotone") {
      const cFactor = 1.25 * contrast;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] === 0) continue;
        let lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
        lum = Math.max(0, Math.min(1, (lum - 0.5) * cFactor + 0.5));
        data[i] = Math.round(ar * (1 - lum) + 248 * lum);
        data[i + 1] = Math.round(ag * (1 - lum) + 246 * lum);
        data[i + 2] = Math.round(ab * (1 - lum) + 242 * lum);
      }
    } else if (filter === "vivid") {
      const cFactor = 1.18 * contrast;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] === 0) continue;
        let r = (data[i] - 128) * cFactor + 128;
        let g = (data[i + 1] - 128) * cFactor + 128;
        let b = (data[i + 2] - 128) * cFactor + 128;
        const avg = (r + g + b) / 3;
        r = avg + (r - avg) * 1.18;
        g = avg + (g - avg) * 1.18;
        b = avg + (b - avg) * 1.18;
        data[i] = Math.max(0, Math.min(255, r));
        data[i + 1] = Math.max(0, Math.min(255, g));
        data[i + 2] = Math.max(0, Math.min(255, b));
      }
    }

    // 3. Torn grunge mask (jagged distressed fade like the CR7 top-left B&W portrait)
    if (mask === "torn") {
      const rng = mulberry32(seed + 911);
      // Precompute smooth angular roughness
      const harm = Array.from({ length: 8 }, () => ({
        freq: 2 + Math.floor(rng() * 7),
        phase: rng() * Math.PI * 2,
        amp: 0.03 + rng() * 0.06,
      }));
      for (let py = 0; py < h; py++) {
        const ny = (py / h - 0.46) * 2;
        for (let px = 0; px < w; px++) {
          const nx = (px / w - 0.5) * 2;
          const rad = Math.hypot(nx * 1.02, ny * 0.96);
          const ang = Math.atan2(ny, nx);
          let edge = 0.78;
          for (let k = 0; k < harm.length; k++) {
            edge += Math.sin(ang * harm[k].freq + harm[k].phase) * harm[k].amp;
          }
          const grit = (rng() - 0.5) * 0.14;
          const alphaScale = Math.max(0, Math.min(1, (edge - rad + grit) / 0.24));
          const i = (py * w + px) * 4;
          data[i + 3] = Math.round(data[i + 3] * alphaScale);
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  // 4. Soft radial vignette mask (melts edges cleanly into poster background)
  if (mask === "vignette") {
    ctx.save();
    ctx.globalCompositeOperation = "destination-in";
    const grad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.46,
      Math.min(w, h) * 0.24,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.52
    );
    grad.addColorStop(0, "rgba(0,0,0,1)");
    grad.addColorStop(0.68, "rgba(0,0,0,0.92)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  if (fxCache.size >= MAX_FX_CACHE) {
    const oldest = fxCache.keys().next().value;
    fxCache.delete(oldest);
  }
  fxCache.set(cacheKey, canvas);
  return canvas;
}

/* Fast BFS edge-connected background remover sampled from image corners */
function applyEdgeFloodCutout(data, w, h, tolerance = 36, feather = 18) {
  // Sample average color from top corners (usually studio/wall background)
  const samples = [
    0,
    (w - 1) * 4,
    (Math.floor(h * 0.15) * w) * 4,
    (Math.floor(h * 0.15) * w + w - 1) * 4,
  ];
  let br = 0, bg = 0, bb = 0, count = 0;
  for (const idx of samples) {
    if (data[idx + 3] > 128) {
      br += data[idx];
      bg += data[idx + 1];
      bb += data[idx + 2];
      count++;
    }
  }
  if (count === 0) return;
  br /= count;
  bg /= count;
  bb /= count;

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0, tail = 0;

  const tolSq = (tolerance * 1.75) ** 2;
  const softSq = ((tolerance + feather) * 1.75) ** 2;

  const pushIfBg = (x, y) => {
    const pos = y * w + x;
    if (visited[pos]) return;
    const i = pos * 4;
    const dr = data[i] - br;
    const dg = data[i + 1] - bg;
    const db = data[i + 2] - bb;
    const dSq = dr * dr + dg * dg + db * db;
    if (dSq <= softSq) {
      visited[pos] = 1;
      if (dSq <= tolSq) {
        data[i + 3] = 0;
        queue[tail++] = pos;
      } else {
        const t = (Math.sqrt(dSq) - Math.sqrt(tolSq)) / Math.max(1, Math.sqrt(softSq) - Math.sqrt(tolSq));
        data[i + 3] = Math.round(data[i + 3] * t);
      }
    }
  };

  for (let x = 0; x < w; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    pushIfBg(0, y);
    pushIfBg(w - 1, y);
  }

  while (head < tail) {
    const pos = queue[head++];
    const x = pos % w;
    const y = (pos - x) / w;
    if (x > 0) pushIfBg(x - 1, y);
    if (x < w - 1) pushIfBg(x + 1, y);
    if (y > 0) pushIfBg(x, y - 1);
    if (y < h - 1) pushIfBg(x, y + 1);
  }
}
