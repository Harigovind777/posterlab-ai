# PosterLab AI — 4K & 5K Browser Wallpaper Studio

Turn **any uploaded image** into an extreme-quality **MacBook Retina, 5K Studio Display, Desktop 4K, Ultrawide 21:9, iPhone, Android, or iPad wallpaper** — running **100% client-side in your browser** (zero backend, zero API keys, instant GitHub Pages deployment).

## Features

- **100% Local Browser AI Engine**:
  - **Neural Subject Cutout** (`@imgly/background-removal` ISNet FP16 in WebGPU/WASM, with instant offline edge-flood fallback) for clean subject isolation and **iOS Lock Screen Depth Effect**.
  - **Auto K-Means Palette Extractor** sampling 5 harmonious colors from every uploaded photo.
  - **Smart Saliency Focal-Point Detection** so subjects automatically land inside OS safe zones (away from the iPhone clock, Dynamic Island, Mac notch, and Dock).
- **Extreme-Quality 4K / 5K Export Engine**:
  - Progressive multi-step high-quality upsampling up to **5120 × 2880 (5K)**.
  - **Adaptive Unsharp Mask (USM)** detail restoration, **7 Pro Color LUTs** (*Original Pro*, *Apple Vivid*, *Kodak Portra*, *Tokyo Neon*, *Teal & Orange*, *Editorial Noir*, *Obsidian Matte*), **35mm micro-grain**, and **8-bit anti-banding dithering** for OLED & Retina displays.
- **6 Smart Fit Wallpaper Styles**:
  - **Adaptive Full-Bleed** (seamless edge-extended ambient aura)
  - **Spatial Aura** (Apple-style palette mesh + AI cutout + Depth Effect)
  - **Liquid Glass** (frosted floating glass frame over velvety ambient blur)
  - **Cinematic 35mm** (anamorphic film gate + halation bloom + micro-caption)
  - **Editorial Studio** (gallery matte + extracted 5-swatch palette bar)
  - **Y2K PosterLab** (3D metallic chrome headline + scannable Code 128 barcode)
- **Live OS Safe-Zone Mockups & Before/After Compare**:
  - Toggle realistic **macOS** (menu bar, notch, Dock, desktop icons), **Windows/Desktop** (taskbar), and **iPhone Lock Screen** (live clock + Depth Effect foreground overlap) overlays, plus a draggable split-compare slider.
- **One-Click Full Device Pack (`.ZIP`)**:
  - Export **MacBook Pro 16" Retina + Desktop 4K UHD + Phone Lock Screen + Phone Home Screen (soft blurred)** together in a single ZIP archive.

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Live Deployment (GitHub Pages)

This project is configured with `base: "./"` in `vite.config.js` and publishes the compiled `dist/` bundle to the `gh-pages` branch for zero-config GitHub Pages hosting at `https://harigovind777.github.io/posterlab-ai/`.
