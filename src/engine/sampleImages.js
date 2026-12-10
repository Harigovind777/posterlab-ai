/* High-resolution procedural starter artworks so PosterLab AI looks crisp
   on first load (zero broken external links, works offline on GitHub Pages). */

function createCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function drawAlpineSunset() {
  const w = 1600;
  const h = 1600;
  const c = createCanvas(w, h);
  const ctx = c.getContext("2d");

  // Sky twilight gradient
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
  sky.addColorStop(0, "#0b1026");
  sky.addColorStop(0.28, "#261b4d");
  sky.addColorStop(0.55, "#8b2d68");
  sky.addColorStop(0.82, "#ea5845");
  sky.addColorStop(1, "#fbbf64");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Glowing sun orb
  const sun = ctx.createRadialGradient(w * 0.5, h * 0.46, 15, w * 0.5, h * 0.46, w * 0.34);
  sun.addColorStop(0, "rgba(255,248,220,0.98)");
  sun.addColorStop(0.22, "rgba(255,204,112,0.85)");
  sun.addColorStop(0.55, "rgba(244,96,74,0.28)");
  sun.addColorStop(1, "rgba(244,96,74,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  // Stars in upper twilight
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 160; i++) {
    const sx = rand() * w;
    const sy = rand() * h * 0.36;
    const r = 0.7 + rand() * 1.6;
    ctx.fillStyle = `rgba(255,255,255,${0.25 + rand() * 0.65})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Layered mountain ranges
  const drawRidge = (baseY, amp, color, freq, phase) => {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 12) {
      const t = x / w;
      const y =
        baseY -
        Math.abs(Math.sin(t * Math.PI * freq + phase)) * amp -
        Math.sin(t * Math.PI * freq * 2.7 + phase) * (amp * 0.22) -
        Math.exp(-Math.pow((t - 0.5) * 4.2, 2)) * amp * 0.65;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };

  drawRidge(h * 0.64, 210, "#3b1f4c", 2.2, 0.5);
  drawRidge(h * 0.7, 250, "#1d1435", 1.7, 1.4);
  drawRidge(h * 0.77, 165, "#0d0b1e", 2.5, 2.3);

  // Mirror lake at bottom
  const lakeY = h * 0.75;
  const lake = ctx.createLinearGradient(0, lakeY, 0, h);
  lake.addColorStop(0, "#1c1330");
  lake.addColorStop(0.4, "#2d1741");
  lake.addColorStop(1, "#090714");
  ctx.fillStyle = lake;
  ctx.fillRect(0, lakeY, w, h - lakeY);

  // Golden sun shimmer ripples on water
  for (let i = 0; i < 42; i++) {
    const ry = lakeY + 14 + i * 9;
    const spread = Math.max(24, 260 - i * 4.5 + Math.sin(i * 1.9) * 35);
    const alpha = Math.max(0.05, 0.52 - i * 0.011);
    ctx.fillStyle = `rgba(255, 198, 118, ${alpha})`;
    ctx.fillRect(w * 0.5 - spread / 2, ry, spread, 3.5);
  }

  return c.toDataURL("image/png");
}

function drawCyberStudioPortrait() {
  const w = 1400;
  const h = 1750;
  const c = createCanvas(w, h);
  const ctx = c.getContext("2d");

  // Clean dark obsidian studio backdrop (great for AI cutout demo!)
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 40, w * 0.5, h * 0.5, w * 0.85);
  bg.addColorStop(0, "#192338");
  bg.addColorStop(0.55, "#0c111e");
  bg.addColorStop(1, "#05070e");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle rim halo behind subject
  const halo = ctx.createRadialGradient(w * 0.5, h * 0.44, 60, w * 0.5, h * 0.44, 460);
  halo.addColorStop(0, "rgba(56, 189, 248, 0.35)");
  halo.addColorStop(0.55, "rgba(168, 85, 247, 0.16)");
  halo.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);

  // Stylized chrome/obsidian astronaut bust in center
  ctx.save();
  // Shoulders / suit torso
  const suit = ctx.createLinearGradient(w * 0.24, h * 0.56, w * 0.76, h * 0.96);
  suit.addColorStop(0, "#e2e8f0");
  suit.addColorStop(0.45, "#94a3b8");
  suit.addColorStop(1, "#1e293b");
  ctx.fillStyle = suit;
  ctx.beginPath();
  ctx.moveTo(w * 0.16, h * 0.96);
  ctx.quadraticCurveTo(w * 0.19, h * 0.64, w * 0.37, h * 0.59);
  ctx.lineTo(w * 0.63, h * 0.59);
  ctx.quadraticCurveTo(w * 0.81, h * 0.64, w * 0.84, h * 0.96);
  ctx.closePath();
  ctx.fill();

  // Suit chest panel & neon accent stripe
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.roundRect(w * 0.38, h * 0.68, w * 0.24, h * 0.14, 24);
  ctx.fill();
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(w * 0.41, h * 0.71, w * 0.12, 12);
  ctx.fillStyle = "#f43f5e";
  ctx.fillRect(w * 0.55, h * 0.71, w * 0.04, 12);

  // Helmet shell
  const helmGrad = ctx.createRadialGradient(w * 0.44, h * 0.35, 30, w * 0.5, h * 0.42, 260);
  helmGrad.addColorStop(0, "#f8fafc");
  helmGrad.addColorStop(0.55, "#cbd5e1");
  helmGrad.addColorStop(0.88, "#475569");
  helmGrad.addColorStop(1, "#0f172a");
  ctx.fillStyle = helmGrad;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.42, 235, 255, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iridescent mirrored visor
  const visor = ctx.createLinearGradient(w * 0.34, h * 0.3, w * 0.66, h * 0.52);
  visor.addColorStop(0, "#020617");
  visor.addColorStop(0.32, "#1d4ed8");
  visor.addColorStop(0.58, "#06b6d4");
  visor.addColorStop(0.82, "#f43f5e");
  visor.addColorStop(1, "#fbbf24");
  ctx.fillStyle = visor;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.42, 175, 145, 0, 0, Math.PI * 2);
  ctx.fill();

  // Specular visor reflection arc
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.beginPath();
  ctx.ellipse(w * 0.44, h * 0.36, 75, 28, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Neon cyan rim highlight
  ctx.strokeStyle = "rgba(56, 189, 248, 0.75)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.42, 236, -Math.PI * 0.85, -Math.PI * 0.15);
  ctx.stroke();
  ctx.restore();

  return c.toDataURL("image/png");
}

function drawTokyoNeonStreet() {
  const w = 1800;
  const h = 1200;
  const c = createCanvas(w, h);
  const ctx = c.getContext("2d");

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#070312");
  sky.addColorStop(0.52, "#190a36");
  sky.addColorStop(0.75, "#3b0a45");
  sky.addColorStop(1, "#090614");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Magenta + cyan atmospheric glow
  const g1 = ctx.createRadialGradient(w * 0.28, h * 0.48, 20, w * 0.28, h * 0.48, 520);
  g1.addColorStop(0, "rgba(236, 72, 153, 0.55)");
  g1.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const g2 = ctx.createRadialGradient(w * 0.72, h * 0.42, 20, w * 0.72, h * 0.42, 560);
  g2.addColorStop(0, "rgba(34, 211, 238, 0.5)");
  g2.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  // Perspective skyline towers
  const buildings = [
    [0.02, 0.12, 0.62, "#0d0920", "#22d3ee"],
    [0.12, 0.14, 0.76, "#120c2c", "#f43f5e"],
    [0.24, 0.11, 0.54, "#0a071a", "#a855f7"],
    [0.34, 0.13, 0.68, "#160e33", "#38bdf8"],
    [0.54, 0.12, 0.72, "#140c2e", "#ec4899"],
    [0.64, 0.14, 0.82, "#0b081d", "#22d3ee"],
    [0.76, 0.12, 0.58, "#160e32", "#fbbf24"],
    [0.86, 0.14, 0.7, "#0d091f", "#f43f5e"],
  ];

  for (const [bx, bw, bh, fill, neon] of buildings) {
    const x = bx * w;
    const width = bw * w;
    const height = bh * h;
    const y = h * 0.86 - height;
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, width, height);

    // Lit window grid
    ctx.fillStyle = neon;
    ctx.globalAlpha = 0.55;
    for (let wy = y + 28; wy < h * 0.78; wy += 28) {
      for (let wx = x + 16; wx < x + width - 22; wx += 24) {
        if ((wx * 7 + wy * 13) % 5 !== 0) {
          ctx.fillRect(wx, wy, 12, 8);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  // Wet street + perspective neon light trails
  ctx.fillStyle = "#080512";
  ctx.fillRect(0, h * 0.76, w, h * 0.24);

  const trails = [
    { color: "#22d3ee", x1: w * 0.48, x2: w * 0.08, width: 10 },
    { color: "#22d3ee", x1: w * 0.49, x2: w * 0.24, width: 5 },
    { color: "#f43f5e", x1: w * 0.52, x2: w * 0.92, width: 12 },
    { color: "#fbbf24", x1: w * 0.51, x2: w * 0.75, width: 6 },
  ];
  for (const t of trails) {
    ctx.save();
    ctx.strokeStyle = t.color;
    ctx.shadowColor = t.color;
    ctx.shadowBlur = 24;
    ctx.lineWidth = t.width;
    ctx.beginPath();
    ctx.moveTo(t.x1, h * 0.76);
    ctx.lineTo(t.x2, h);
    ctx.stroke();
    ctx.restore();
  }

  // Glowing horizon core
  const core = ctx.createRadialGradient(w * 0.5, h * 0.76, 5, w * 0.5, h * 0.76, 220);
  core.addColorStop(0, "rgba(255,255,255,0.95)");
  core.addColorStop(0.35, "rgba(34,211,238,0.65)");
  core.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = core;
  ctx.fillRect(w * 0.25, h * 0.5, w * 0.5, h * 0.5);

  return c.toDataURL("image/png");
}

let cachedSamples = null;

export function getSampleGallery() {
  if (!cachedSamples) {
    cachedSamples = [
      {
        id: "alpine-sunset",
        name: "Alpine Twilight",
        subtitle: "Landscape • High Dynamic Range",
        dataUrl: drawAlpineSunset(),
      },
      {
        id: "cyber-astronaut",
        name: "Orbit Chrome",
        subtitle: "Portrait • Depth Cutout Ready",
        dataUrl: drawCyberStudioPortrait(),
      },
      {
        id: "tokyo-neon",
        name: "Neo Tokyo Drive",
        subtitle: "Widescreen • Cyber Neon",
        dataUrl: drawTokyoNeonStreet(),
      },
    ];
  }
  return cachedSamples;
}
