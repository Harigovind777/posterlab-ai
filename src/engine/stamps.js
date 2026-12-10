/* Procedural Y2K, Brutalist & Editorial Grunge vector stamps and effects.
   Every graphic scales crisply to 2K export resolution. */

import { drawBarcode } from "./code128";
import { mulberry32, hexToRgb } from "./photoFx";

/* ── Distressed editorial paper background + subtle halftone grit & hairline grid */
const bgCache = new Map();

export function drawPaperBackground(ctx, width, height, { paperColor, inkColor, accentColor, grit = 0.55, grid = true, seed = 7 }) {
  const key = `${width}x${height}|${paperColor}|${inkColor}|${accentColor}|${grit.toFixed(2)}|${grid}|${seed}`;
  let off = bgCache.get(key);
  if (!off) {
    off = document.createElement("canvas");
    off.width = width;
    off.height = height;
    const g = off.getContext("2d");

    // Base paper fill
    g.fillStyle = paperColor;
    g.fillRect(0, 0, width, height);

    // Subtle aged paper tone clouds
    const [ir, ig, ib] = hexToRgb(inkColor);
    const rng = mulberry32(seed * 131 + 17);
    for (let i = 0; i < 8; i++) {
      const cx = rng() * width;
      const cy = rng() * height;
      const rad = Math.max(width, height) * (0.2 + rng() * 0.35);
      const grad = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
      grad.addColorStop(0, `rgba(${ir},${ig},${ib},${0.045 * grit})`);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, width, height);
    }

    // Editorial architectural hairlines & corner reticles
    if (grid) {
      g.strokeStyle = `rgba(${ir},${ig},${ib},0.09)`;
      g.lineWidth = 1;
      g.beginPath();
      // Diagonal graphic slash lines like the reference poster
      g.moveTo(width * 0.39, 0);
      g.lineTo(width * 0.28, height * 0.65);
      g.moveTo(width * 0.61, height * 0.08);
      g.lineTo(width * 0.84, height * 0.08);
      g.moveTo(width * 0.72, height * 0.62);
      g.lineTo(width, height * 0.62);
      // Border frame ticks
      g.moveTo(width * 0.025, height * 0.04);
      g.lineTo(width * 0.025, height * 0.96);
      g.stroke();
    }

    // Fine distressed ink speckles & scratch fibers
    const speckCount = Math.round(2800 * grit);
    for (let i = 0; i < speckCount; i++) {
      const x = rng() * width;
      const y = rng() * height;
      const sz = rng() < 0.88 ? 1.4 : 2.8 + rng() * 3.2;
      const alpha = (0.04 + rng() * 0.22) * grit;
      g.fillStyle = `rgba(${ir},${ig},${ib},${alpha})`;
      g.fillRect(x, y, sz, sz);
    }

    // Distressed scratch lines
    g.strokeStyle = `rgba(${ir},${ig},${ib},${0.16 * grit})`;
    for (let i = 0; i < Math.round(32 * grit); i++) {
      const x = rng() * width;
      const y = rng() * height;
      const len = 18 + rng() * 95;
      const ang = (rng() - 0.5) * Math.PI;
      g.lineWidth = 0.6 + rng() * 1.1;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      g.stroke();
    }

    if (bgCache.size > 12) bgCache.clear();
    bgCache.set(key, off);
  }
  ctx.drawImage(off, 0, 0);
}

/* ── 3D Metallic Chrome Wordmark ("CR7" Y2K style) */
export function drawChromeText(ctx, layer, palette) {
  const {
    text = "CR7",
    width,
    height,
    accent = palette.accent,
    skew = -0.24,
    glint = true,
  } = layer;

  ctx.save();
  ctx.translate(width / 2, height / 2);

  // Measure and auto-fit text cleanly to box
  const display = String(text || "CR7").toUpperCase();
  let fontSize = Math.round(height * 0.78);
  ctx.font = `900 ${fontSize}px 'Archivo Black', 'Anton', sans-serif`;
  const measured = ctx.measureText(display).width;
  if (measured > width * 0.86) {
    fontSize = Math.max(24, Math.floor(fontSize * ((width * 0.86) / measured)));
    ctx.font = `900 ${fontSize}px 'Archivo Black', 'Anton', sans-serif`;
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.transform(1, 0, skew, 1, 0, 0);

  // 1. Deep 3D beveled extrusion shadow
  for (let d = 14; d >= 1; d--) {
    const shade = Math.round(16 + d * 3);
    ctx.fillStyle = `rgb(${shade},${shade},${shade + 4})`;
    ctx.fillText(display, d * 0.9, d * 0.95);
  }

  // 2. Outer metallic dark chrome rim
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(6, fontSize * 0.085);
  const rimGrad = ctx.createLinearGradient(0, -fontSize * 0.55, 0, fontSize * 0.55);
  rimGrad.addColorStop(0, "#ffffff");
  rimGrad.addColorStop(0.28, "#2a2d34");
  rimGrad.addColorStop(0.52, "#eef2f8");
  rimGrad.addColorStop(0.75, "#15171c");
  rimGrad.addColorStop(1, "#c2c9d4");
  ctx.strokeStyle = rimGrad;
  ctx.strokeText(display, 0, 0);

  // 3. Horizon-reflection chrome interior gradient (classic Y2K liquid silver)
  const chromeGrad = ctx.createLinearGradient(0, -fontSize * 0.48, 0, fontSize * 0.48);
  chromeGrad.addColorStop(0.0, "#f9fbff");
  chromeGrad.addColorStop(0.22, "#9ca4b2");
  chromeGrad.addColorStop(0.42, "#ffffff");
  chromeGrad.addColorStop(0.50, "#1c1f26");
  chromeGrad.addColorStop(0.58, "#525866");
  chromeGrad.addColorStop(0.78, "#eef3fa");
  chromeGrad.addColorStop(1.0, "#464c59");
  ctx.fillStyle = chromeGrad;
  ctx.fillText(display, 0, 0);

  // 4. Inner hairline specular edge
  ctx.lineWidth = Math.max(1.5, fontSize * 0.018);
  ctx.strokeStyle = "rgba(255,255,255,0.88)";
  ctx.strokeText(display, -1, -1.5);

  ctx.restore();

  // 5. Starburst glint flare on top-right corner of the chrome wordmark
  if (glint) {
    const gx = width * 0.87;
    const gy = height * 0.25;
    drawStarFlareAt(ctx, gx, gy, Math.min(width, height) * 0.26, "#ffffff", accent);
  }
}

/* ── Retro OS 95/98 Terminal Window widget ("CR7.jpg") */
export function drawRetroWindow(ctx, layer) {
  const {
    width,
    height,
    title = "CR7.jpg",
    lines = ["> HARD WORK", "> DISCIPLINE", "> DEDICATION", "> SUCCESS"],
    showCursor = true,
  } = layer;

  const barH = Math.max(22, Math.round(height * 0.16));
  const scrollW = Math.max(16, Math.round(width * 0.075));

  ctx.save();
  // Hard retro drop shadow
  ctx.fillStyle = "rgba(0,0,0,0.38)";
  ctx.fillRect(6, 6, width, height);

  // Window body (crisp black terminal)
  ctx.fillStyle = "#111214";
  ctx.fillRect(0, 0, width, height);

  // 3D beveled silver border
  ctx.strokeStyle = "#d9dce2";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(1, 1, width - 2, height - 2);

  // Title bar
  const titleGrad = ctx.createLinearGradient(0, 0, width, 0);
  titleGrad.addColorStop(0, "#24262b");
  titleGrad.addColorStop(1, "#4e525c");
  ctx.fillStyle = titleGrad;
  ctx.fillRect(2, 2, width - 4, barH);

  // Title text
  ctx.fillStyle = "#f4f4f6";
  ctx.font = `700 ${Math.round(barH * 0.56)}px 'JetBrains Mono', monospace`;
  ctx.textBaseline = "middle";
  ctx.fillText(title, 10, 2 + barH / 2);

  // Window control buttons (minimize / maximize / close)
  const btnSz = Math.round(barH * 0.62);
  const btnY = 2 + Math.round((barH - btnSz) / 2);
  const labels = ["_", "□", "×"];
  for (let i = 0; i < 3; i++) {
    const bx = width - 6 - (3 - i) * (btnSz + 3);
    ctx.fillStyle = "#c9ccd2";
    ctx.fillRect(bx, btnY, btnSz, btnSz);
    ctx.strokeStyle = "#111";
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, btnY, btnSz, btnSz);
    ctx.fillStyle = "#111";
    ctx.font = `700 ${Math.round(btnSz * 0.8)}px 'JetBrains Mono', monospace`;
    ctx.textAlign = "center";
    ctx.fillText(labels[i], bx + btnSz / 2, btnY + btnSz / 2 + 0.5);
  }
  ctx.textAlign = "left";

  // Right-side classic scrollbar
  const sbX = width - scrollW - 3;
  const sbY = barH + 4;
  const sbH = height - barH - 7;
  ctx.fillStyle = "#484b52";
  ctx.fillRect(sbX, sbY, scrollW, sbH);
  // Up/down arrow boxes
  ctx.fillStyle = "#cfd2d8";
  ctx.fillRect(sbX + 1, sbY + 1, scrollW - 2, scrollW - 2);
  ctx.fillRect(sbX + 1, sbY + sbH - scrollW + 1, scrollW - 2, scrollW - 2);
  // Thumb
  ctx.fillStyle = "#e6e8ec";
  ctx.fillRect(sbX + 2, sbY + scrollW + 6, scrollW - 4, Math.max(20, sbH * 0.42));

  // Terminal lines
  const bodyLines = Array.isArray(lines) ? lines : String(lines).split("\n");
  const fontSz = Math.max(11, Math.min(22, Math.round((height - barH) / Math.max(5.2, bodyLines.length + 1.8))));
  ctx.fillStyle = "#f0f1f4";
  ctx.font = `600 ${fontSz}px 'JetBrains Mono', monospace`;
  let ty = barH + 14 + fontSz * 0.5;
  for (const line of bodyLines) {
    if (ty > height - 10) break;
    ctx.fillText(line, 12, ty);
    ty += fontSz * 1.42;
  }

  // Classic crisp pixel pointer cursor overlapping bottom-right
  if (showCursor) {
    ctx.save();
    ctx.translate(width * 0.78, height * 0.78);
    const s = Math.max(0.8, Math.min(1.5, width / 230));
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 28);
    ctx.lineTo(7, 21);
    ctx.lineTo(13, 33);
    ctx.lineTo(18, 30);
    ctx.lineTo(12, 18);
    ctx.lineTo(22, 18);
    ctx.closePath();
    ctx.fillStyle = "#111111";
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

/* ── 3D Wireframe Globe (projected latitude & longitude arcs!) */
export function drawWireframeGlobe(ctx, width, height, color, { tilt = 0.42, spin = 0.35, rings = 7, meridians = 10 } = {}) {
  const cx = width / 2;
  const cy = height / 2;
  const R = Math.min(width, height) * 0.46;

  ctx.save();
  ctx.strokeStyle = color;

  const project = (lat, lon) => {
    const cl = Math.cos(lat);
    const x0 = cl * Math.sin(lon + spin);
    const y0 = Math.sin(lat);
    const z0 = cl * Math.cos(lon + spin);
    // Tilt around X axis
    const y1 = y0 * Math.cos(tilt) - z0 * Math.sin(tilt);
    const z1 = y0 * Math.sin(tilt) + z0 * Math.cos(tilt);
    return { x: cx + x0 * R, y: cy - y1 * R, z: z1 };
  };

  // Outer circle rim
  ctx.lineWidth = Math.max(1.4, R * 0.012);
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();

  // Latitude rings
  const steps = 64;
  for (let i = 1; i < rings; i++) {
    const lat = -Math.PI / 2 + (i * Math.PI) / rings;
    drawProjectedCurve(ctx, steps, (t) => project(lat, t * Math.PI * 2), R);
  }

  // Longitude meridians
  for (let j = 0; j < meridians; j++) {
    const lon = (j * Math.PI) / meridians;
    drawProjectedCurve(ctx, steps, (t) => project(-Math.PI / 2 + t * Math.PI * 2, lon), R);
  }

  // Orbital halo ring
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.32);
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = Math.max(1.1, R * 0.008);
  ctx.beginPath();
  ctx.ellipse(0, 0, R * 1.12, R * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawProjectedCurve(ctx, steps, fn, R) {
  let prev = fn(0);
  for (let s = 1; s <= steps; s++) {
    const cur = fn(s / steps);
    const front = (prev.z + cur.z) * 0.5 >= 0;
    ctx.globalAlpha = front ? 0.82 : 0.25;
    ctx.lineWidth = front ? Math.max(1.2, R * 0.009) : Math.max(0.7, R * 0.005);
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(cur.x, cur.y);
    ctx.stroke();
    prev = cur;
  }
}

/* ── 4-Point Y2K Star Flare */
export function drawStarFlareAt(ctx, cx, cy, r, coreColor = "#111111", glowColor = null) {
  ctx.save();
  ctx.translate(cx, cy);
  if (glowColor) {
    const [gr, gg, gb] = hexToRgb(glowColor);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.9);
    g.addColorStop(0, `rgba(${gr},${gg},${gb},0.55)`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = coreColor;
  ctx.beginPath();
  const inner = r * 0.14;
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(inner * 0.35, -inner * 0.35, r, 0);
  ctx.quadraticCurveTo(inner * 0.35, inner * 0.35, 0, r);
  ctx.quadraticCurveTo(-inner * 0.35, inner * 0.35, -r, 0);
  ctx.quadraticCurveTo(-inner * 0.35, -inner * 0.35, 0, -r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/* ── Procedural Grunge Paint Splatter + Dry-Brush Streaks */
export function drawGrungeSplatter(ctx, width, height, color, seed = 19) {
  const rng = mulberry32(seed * 997 + 31);
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;

  // Main organic ink blobs
  const blobs = 6;
  for (let b = 0; b < blobs; b++) {
    const cx = width * (0.2 + rng() * 0.6);
    const cy = height * (0.2 + rng() * 0.6);
    const r = Math.min(width, height) * (0.08 + rng() * 0.16);
    ctx.globalAlpha = 0.55 + rng() * 0.4;
    ctx.beginPath();
    const pts = 14;
    for (let i = 0; i <= pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const rad = r * (0.55 + rng() * 0.8);
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  // Dry-brush diagonal slash strokes
  for (let s = 0; s < 14; s++) {
    const x1 = rng() * width;
    const y1 = rng() * height;
    const len = Math.min(width, height) * (0.2 + rng() * 0.45);
    const ang = -0.9 + (rng() - 0.5) * 0.7;
    ctx.globalAlpha = 0.35 + rng() * 0.5;
    ctx.lineWidth = 1.5 + rng() * 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len);
    ctx.stroke();
  }

  // Fine radial droplets
  for (let d = 0; d < 140; d++) {
    const x = rng() * width;
    const y = rng() * height;
    const rad = 0.8 + rng() * 4.5;
    ctx.globalAlpha = 0.45 + rng() * 0.5;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* ── Hand-Drawn Marker Crown + Graffiti Caption ("THE GOAT" / "CR7") */
export function drawCrownDoodle(ctx, width, height, color, caption = "THE GOAT") {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(3, Math.min(width, height) * 0.045);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Crown geometry (top 45%)
  const cw = width * 0.52;
  const ch = height * 0.32;
  const ox = (width - cw) / 2;
  const oy = height * 0.08;

  ctx.beginPath();
  ctx.moveTo(ox + cw * 0.08, oy + ch);
  ctx.lineTo(ox, oy + ch * 0.22);
  ctx.lineTo(ox + cw * 0.32, oy + ch * 0.62);
  ctx.lineTo(ox + cw * 0.52, oy);
  ctx.lineTo(ox + cw * 0.72, oy + ch * 0.62);
  ctx.lineTo(ox + cw, oy + ch * 0.24);
  ctx.lineTo(ox + cw * 0.9, oy + ch);
  ctx.closePath();
  ctx.stroke();

  // Hand-drawn marker text below
  if (caption) {
    const lines = String(caption).split("\n");
    const fontSz = Math.round(height * (lines.length > 1 ? 0.27 : 0.38));
    ctx.font = `700 ${fontSz}px 'Caveat', cursive`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.translate(width / 2, height * 0.66);
    ctx.rotate(-0.08);
    lines.forEach((ln, idx) => {
      const ly = (idx - (lines.length - 1) / 2) * fontSz * 0.88;
      ctx.fillText(ln, 0, ly);
    });
  }
  ctx.restore();
}

/* ── Circular Crest / Stamp Emblem (custom curved text + center icon) */
export function drawCrestEmblem(ctx, width, height, color, { topText = "EST. 2003", bottomText = "LEGENDARY", centerText = "07" } = {}) {
  const cx = width / 2;
  const cy = height / 2;
  const R = Math.min(width, height) * 0.45;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;

  // Double concentric vintage stamp rings
  ctx.lineWidth = Math.max(2.5, R * 0.045);
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = Math.max(1.5, R * 0.025);
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.68, 0, Math.PI * 2);
  ctx.stroke();

  // Curved top text
  drawArcText(ctx, String(topText).toUpperCase(), cx, cy, R * 0.83, -Math.PI / 2, Math.max(11, R * 0.22), false);
  // Curved bottom text
  drawArcText(ctx, String(bottomText).toUpperCase(), cx, cy, R * 0.85, Math.PI / 2, Math.max(11, R * 0.22), true);

  // Side stars
  drawStarFlareAt(ctx, cx - R * 0.84, cy, R * 0.11, color);
  drawStarFlareAt(ctx, cx + R * 0.84, cy, R * 0.11, color);

  // Center emblem mark
  ctx.font = `900 ${Math.round(R * 0.62)}px 'Archivo Black', sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(centerText).toUpperCase(), cx, cy + 2);
  ctx.restore();
}

function drawArcText(ctx, str, cx, cy, radius, centerAngle, fontSize, flipped) {
  if (!str) return;
  ctx.save();
  ctx.font = `800 ${Math.round(fontSize)}px 'Syne', 'Inter', sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const step = Math.min(0.24, (Math.PI * 0.78) / Math.max(1, str.length));
  const start = centerAngle - ((str.length - 1) * step) / 2;
  for (let i = 0; i < str.length; i++) {
    const idx = flipped ? str.length - 1 - i : i;
    const angle = start + i * step;
    ctx.save();
    ctx.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    ctx.rotate(angle + (flipped ? -Math.PI / 2 : Math.PI / 2));
    ctx.fillText(str[idx], 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

/* ── Barcode + Italic Wide Techno Label ("OLD TRAFFORD") */
export function drawBarcodeStamp(ctx, layer, palette) {
  const { width, height, label = "OLD TRAFFORD", code = "POSTERLAB07", color = palette.ink } = layer;
  ctx.save();
  const labelH = Math.round(height * 0.32);
  ctx.fillStyle = color;
  ctx.font = `italic 800 ${Math.max(11, Math.round(labelH * 0.75))}px 'JetBrains Mono', monospace`;
  ctx.textBaseline = "top";
  ctx.fillText(String(label).toUpperCase(), 0, 0);

  drawBarcode(ctx, code || label, 0, labelH + 4, width, height - labelH - 4, color);
  ctx.restore();
}

/* ── Architectural Stadium / Steel Truss Sketch (bottom-left graphic texture) */
export function drawStadiumSketch(ctx, width, height, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.2, width * 0.005);

  // Angled stadium roof cantilever truss
  const yBase = height * 0.72;
  const yTopL = height * 0.48;
  const yTopR = height * 0.14;

  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(0, yTopL);
  ctx.lineTo(width * 0.92, yTopR);
  ctx.moveTo(0, yBase);
  ctx.lineTo(width * 0.96, height * 0.44);
  ctx.stroke();

  // Truss cross-bracing struts
  const bays = 10;
  for (let i = 0; i <= bays; i++) {
    const t = i / bays;
    const x1 = width * 0.92 * t;
    const y1 = yTopL + (yTopR - yTopL) * t;
    const x2 = width * 0.96 * t;
    const y2 = yBase + (height * 0.44 - yBase) * t;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    if (i < bays) {
      const tn = (i + 1) / bays;
      const xn2 = width * 0.96 * tn;
      const yn2 = yBase + (height * 0.44 - yBase) * tn;
      ctx.moveTo(x1, y1);
      ctx.lineTo(xn2, yn2);
    }
    ctx.stroke();
  }

  // Stand tiers & crowd hatch texture
  ctx.globalAlpha = 0.35;
  for (let r = 0; r < 6; r++) {
    const ry = height * (0.68 + r * 0.05);
    ctx.beginPath();
    ctx.moveTo(width * 0.04, ry);
    ctx.lineTo(width * (0.88 - r * 0.04), ry - height * 0.16);
    ctx.stroke();
  }
  ctx.restore();
}

/* ── Editorial Crosshair / Reticle & Square Matrix Stack */
export function drawMetaMarks(ctx, width, height, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;

  const sq = Math.min(width * 0.65, height * 0.12);
  const cx = width / 2;
  for (let i = 0; i < 4; i++) {
    const y = i * (sq * 1.9);
    if (i === 3) {
      ctx.fillRect(cx - sq / 2, y, sq, sq);
    } else {
      ctx.strokeRect(cx - sq / 2, y, sq, sq);
    }
  }

  // Vertical hairline & target reticle at bottom
  const topLine = sq * 8.2;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx, topLine);
  ctx.lineTo(cx, height - sq * 2.2);
  ctx.stroke();

  const ry = height - sq;
  ctx.beginPath();
  ctx.arc(cx, ry, sq * 0.7, 0, Math.PI * 2);
  ctx.moveTo(cx - sq * 1.2, ry);
  ctx.lineTo(cx + sq * 1.2, ry);
  ctx.moveTo(cx, ry - sq * 1.2);
  ctx.lineTo(cx, ry + sq * 1.2);
  ctx.stroke();
  ctx.restore();
}
