import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Sparkles,
  Upload,
  Download,
  Package,
  Monitor,
  Laptop,
  Smartphone,
  Tablet,
  SlidersHorizontal,
  Wand2,
  Eye,
  EyeOff,
  SplitSquareHorizontal,
  Shuffle,
  RotateCcw,
  Layers,
  Check,
  Loader2,
  Scissors,
  Image as ImageIcon,
} from "lucide-react";
import JSZip from "jszip";
import WallpaperStage from "./components/WallpaperStage";
import {
  COLOR_LUTS,
  DEVICE_PRESETS,
  PACK_TARGETS,
  WALLPAPER_STYLES,
  getDeviceById,
} from "./engine/devices";
import {
  detectFocalPoint,
  extractPalette,
  loadImage,
  runAiBackgroundRemoval,
} from "./engine/aiEngine";
import { getSampleGallery } from "./engine/sampleImages";
import { renderWallpaper } from "./engine/wallpaperRenderer";

const DEFAULT_SETTINGS = {
  style: "ambient-fit",
  lut: "apple-vivid",
  zoom: 1.02,
  offsetX: 0,
  offsetY: 0,
  sharpness: 44,
  grain: 10,
  vignette: 28,
  bgBlur: 65,
  rimGlow: 58,
  title: "ALPINE",
  subtitle: "5K STUDIO MASTER",
  useCutout: false,
  dither: true,
  seed: 1,
};

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function getCategoryIcon(cat) {
  if (cat === "mac") return Laptop;
  if (cat === "desktop") return Monitor;
  if (cat === "phone") return Smartphone;
  return Tablet;
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function canvasToBlob(canvas, format = "png") {
  return new Promise((resolve) => {
    const mime = format === "webp" ? "image/webp" : "image/png";
    const quality = format === "webp" ? 0.96 : 1.0;
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

export default function App() {
  const samples = useMemo(() => getSampleGallery(), []);
  const [sourceDataUrl, setSourceDataUrl] = useState(samples[0].dataUrl);
  const [sourceName, setSourceName] = useState("Alpine Twilight");
  const [sourceImage, setSourceImage] = useState(null);
  const [cutoutImage, setCutoutImage] = useState(null);
  const [cutoutEngine, setCutoutEngine] = useState(null);
  const [palette, setPalette] = useState({
    deep: "#0b1026",
    mid: "#261b4d",
    vibrant: "#ea5845",
    secondary: "#fbbf64",
    light: "#f8fafc",
    swatches: ["#0b1026", "#261b4d", "#ea5845", "#fbbf64", "#f8fafc"],
  });
  const [focal, setFocal] = useState({ cx: 0.5, cy: 0.45, source: "saliency" });

  const [deviceId, setDeviceId] = useState("macbook-13");
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [showMockup, setShowMockup] = useState(true);
  const [compareMode, setCompareMode] = useState(false);
  const [homeScreenBlur, setHomeScreenBlur] = useState(false);
  const [exportFormat, setExportFormat] = useState("png");

  const [previewCanvas, setPreviewCanvas] = useState(null);
  const [depthLayerUrl, setDepthLayerUrl] = useState(null);

  const [aiStatus, setAiStatus] = useState(null); // { phase, pct }
  const [exportStatus, setExportStatus] = useState(null); // string | null
  const [toast, setToast] = useState(null);

  const fileInputRef = useRef(null);
  const device = useMemo(() => getDeviceById(deviceId), [deviceId]);

  const notify = useCallback((msg) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // Analyze any newly loaded source image: extract palette + focal saliency
  useEffect(() => {
    let active = true;
    loadImage(sourceDataUrl)
      .then((img) => {
        if (!active) return;
        setSourceImage(img);
        setCutoutImage(null);
        setCutoutEngine(null);
        const pal = extractPalette(img);
        const foc = detectFocalPoint(img, null);
        setPalette(pal);
        setFocal(foc);
        const isPortraitUpload = img.height > img.width * 1.15;
        setSettings((prev) => ({
          ...prev,
          useCutout: false,
          zoom: isPortraitUpload ? 1.0 : 1.02,
          offsetX: 0,
          offsetY: 0,
          style: isPortraitUpload ? "mobile-to-mac" : prev.style,
        }));
      })
      .catch(() => {
        notify("Could not decode image file.");
      });
    return () => {
      active = false;
    };
  }, [sourceDataUrl, notify]);

  // Clipboard paste (`Cmd+V` / `Ctrl+V`) image upload support
  useEffect(() => {
    const onPaste = async (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            const url = await readFileAsDataUrl(file);
            setSourceDataUrl(url);
            setSourceName("Pasted Image");
            setSettings((prev) => ({ ...prev, title: "CUSTOM" }));
            notify("Pasted image loaded into AI Studio");
            break;
          }
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [notify]);

  // Live crisp preview render (capped to ~1100px max edge for snappy 60fps interaction)
  useEffect(() => {
    if (!sourceImage) return;
    const raf = requestAnimationFrame(() => {
      const maxPreview = 1120;
      const scale = Math.min(1, maxPreview / Math.max(device.width, device.height));
      const pw = Math.max(320, Math.round(device.width * scale));
      const ph = Math.max(320, Math.round(device.height * scale));
      const { canvas, depthLayerUrl: depthUrl } = renderWallpaper({
        sourceImage,
        cutoutImage,
        palette,
        focal,
        device,
        settings,
        targetWidth: pw,
        targetHeight: ph,
        highQuality: false,
        homeScreenBlur,
      });
      setPreviewCanvas(canvas);
      setDepthLayerUrl(depthUrl);
    });
    return () => cancelAnimationFrame(raf);
  }, [sourceImage, cutoutImage, palette, focal, device, settings, homeScreenBlur]);

  const handleFileUpload = useCallback(
    async (file) => {
      if (!file || !file.type.startsWith("image/")) {
        notify("Please select a PNG, JPG, or WebP image.");
        return;
      }
      const url = await readFileAsDataUrl(file);
      const cleanTitle = file.name
        .replace(/\.[^.]+$/, "")
        .replace(/[_-]+/g, " ")
        .trim()
        .slice(0, 18);
      setSourceDataUrl(url);
      setSourceName(file.name);
      setSettings((prev) => ({
        ...prev,
        title: (cleanTitle || "POSTERLAB").toUpperCase(),
      }));
      notify(`Loaded ${file.name} — auto-palette & focal point ready`);
    },
    [notify]
  );

  const handleSelectSample = (sample) => {
    setSourceDataUrl(sample.dataUrl);
    setSourceName(sample.name);
    setSettings((prev) => ({
      ...prev,
      title: sample.name.split(" ")[0].toUpperCase(),
      style: sample.id === "cyber-astronaut" ? "spatial-aura" : prev.style,
    }));
  };

  const handleRunAiCutout = async () => {
    if (!sourceDataUrl || aiStatus) return;
    setAiStatus({ phase: "Initializing browser AI…", pct: 5 });
    try {
      const result = await runAiBackgroundRemoval(sourceDataUrl, (p) => {
        setAiStatus(p);
      });
      setCutoutImage(result.image);
      setCutoutEngine(result.engine);
      const exactFocal = detectFocalPoint(sourceImage, result.image);
      setFocal(exactFocal);
      setSettings((prev) => ({
        ...prev,
        useCutout: true,
        style: prev.style === "ambient-fit" ? "spatial-aura" : prev.style,
      }));
      notify(
        result.engine === "neural"
          ? "Neural AI Cutout ready — Depth Effect unlocked!"
          : "Subject Cutout ready — Depth Effect unlocked!"
      );
    } catch (err) {
      notify(`AI Cutout failed: ${err?.message || "unknown error"}`);
    } finally {
      setTimeout(() => setAiStatus(null), 400);
    }
  };

  const updateSetting = useCallback((key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleDragOffset = useCallback((dx, dy) => {
    setSettings((prev) => ({
      ...prev,
      offsetX: Math.max(-1, Math.min(1, prev.offsetX + dx)),
      offsetY: Math.max(-1, Math.min(1, prev.offsetY + dy)),
    }));
  }, []);

  const handleWheelZoom = useCallback((delta) => {
    setSettings((prev) => ({
      ...prev,
      zoom: Math.max(0.65, Math.min(2.2, Number((prev.zoom + delta).toFixed(3)))),
    }));
  }, []);

  const handleResetFraming = useCallback(() => {
    setSettings((prev) => ({ ...prev, zoom: 1.02, offsetX: 0, offsetY: 0 }));
    notify("Auto-centered to AI focal safe zone");
  }, [notify]);

  const handleVibeRemix = () => {
    const nextStyle =
      WALLPAPER_STYLES[Math.floor(Math.random() * WALLPAPER_STYLES.length)].id;
    const nextLut = COLOR_LUTS[Math.floor(Math.random() * COLOR_LUTS.length)].id;
    setSettings((prev) => ({
      ...prev,
      style: nextStyle,
      lut: nextLut,
      seed: prev.seed + 1,
    }));
    notify(`Remixed → ${nextStyle.replace("-", " ")} + ${nextLut}`);
  };

  // Single native 4K / 5K export
  const handleExportSingle = async () => {
    if (!sourceImage || exportStatus) return;
    setExportStatus(`Rendering ${device.resolutionLabel}…`);
    await new Promise((r) => setTimeout(r, 40));
    try {
      const { canvas } = renderWallpaper({
        sourceImage,
        cutoutImage,
        palette,
        focal,
        device,
        settings,
        targetWidth: device.width,
        targetHeight: device.height,
        highQuality: true,
        homeScreenBlur,
      });
      const blob = await canvasToBlob(canvas, exportFormat);
      const slug = (settings.title || "wallpaper").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const suffix = homeScreenBlur ? "-homescreen" : "";
      triggerBlobDownload(
        blob,
        `posterlab-${slug}-${device.id}-${device.width}x${device.height}${suffix}.${exportFormat}`
      );
      notify(`Exported ${device.resolutionLabel} ${exportFormat.toUpperCase()}!`);
    } finally {
      setExportStatus(null);
    }
  };

  // One-click Full Device Pack (.ZIP): Mac + 4K Desktop + iPhone Lock + iPhone Home
  const handleExportPack = async () => {
    if (!sourceImage || exportStatus) return;
    const zip = new JSZip();
    const slug = (settings.title || "wallpaper").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const folder = zip.folder(`posterlab-${slug}-pack`);

    try {
      for (let i = 0; i < PACK_TARGETS.length; i++) {
        const target = PACK_TARGETS[i];
        const dev = getDeviceById(target.deviceId);
        setExportStatus(`Pack ${i + 1}/${PACK_TARGETS.length}: ${dev.shortName} (${dev.resolutionLabel})…`);
        await new Promise((r) => setTimeout(r, 35));

        const { canvas } = renderWallpaper({
          sourceImage,
          cutoutImage,
          palette,
          focal,
          device: dev,
          settings,
          targetWidth: dev.width,
          targetHeight: dev.height,
          highQuality: true,
          homeScreenBlur: target.homeScreenBlur,
        });
        const blob = await canvasToBlob(canvas, exportFormat);
        folder.file(`${target.fileName}-${dev.width}x${dev.height}.${exportFormat}`, blob);
      }

      setExportStatus("Compressing Full Device Pack (.zip)…");
      const zipBlob = await zip.generateAsync({ type: "blob" });
      triggerBlobDownload(zipBlob, `posterlab-${slug}-full-device-pack.zip`);
      notify("Downloaded Full Device Pack (Mac + 4K PC + Phone Lock & Home)!");
    } finally {
      setExportStatus(null);
    }
  };

  const upscaleFactor = useMemo(() => {
    if (!sourceImage) return "1.0×";
    const sw = sourceImage.naturalWidth || sourceImage.width;
    const sh = sourceImage.naturalHeight || sourceImage.height;
    const ratio = Math.max(device.width / sw, device.height / sh);
    return `${Math.max(1, ratio).toFixed(1)}×`;
  }, [sourceImage, device]);

  const isPortraitSource = useMemo(() => {
    if (!sourceImage) return false;
    return (sourceImage.naturalHeight || sourceImage.height) > (sourceImage.naturalWidth || sourceImage.width) * 1.12;
  }, [sourceImage]);

  const handleQuickMobileToMac13 = (targetStyle = "mobile-to-mac") => {
    setDeviceId("macbook-13");
    setHomeScreenBlur(false);
    setSettings((prev) => ({
      ...prev,
      style: targetStyle,
      zoom: 1.0,
      offsetX: 0,
      offsetY: 0,
    }));
    notify('Converted mobile wallpaper → Mac 13" (2560×1664)!');
  };

  const showTypographyControls =
    settings.style === "editorial-minimal" ||
    settings.style === "cinematic-film" ||
    settings.style === "y2k-posterlab";

  return (
    <div className="studio-shell">
      {/* ── Top Bar ────────────────────────────────────────────────────────── */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <Sparkles size={15} />
          </div>
          <div>
            <div className="brand-title">PosterLab AI</div>
            <div className="brand-sub">4K / 5K Browser Wallpaper Studio</div>
          </div>
        </div>

        <nav className="device-switcher" aria-label="Target device presets">
          {DEVICE_PRESETS.map((d) => {
            const Icon = getCategoryIcon(d.category);
            return (
              <button
                key={d.id}
                type="button"
                className={`device-pill ${d.id === deviceId ? "active" : ""}`}
                onClick={() => setDeviceId(d.id)}
                title={`${d.name} (${d.resolutionLabel})`}
              >
                <Icon size={13} />
                <span>{d.shortName}</span>
              </button>
            );
          })}
        </nav>

        <div className="topbar-actions">
          <button
            type="button"
            className={`icon-toggle ${showMockup ? "active" : ""}`}
            onClick={() => setShowMockup((v) => !v)}
            title="Toggle OS Safe-Zone Mockup Overlay"
          >
            {showMockup ? <Eye size={14} /> : <EyeOff size={14} />}
            <span>Mockup</span>
          </button>

          <button
            type="button"
            className={`icon-toggle ${compareMode ? "active" : ""}`}
            onClick={() => setCompareMode((v) => !v)}
            title="Compare Original vs Enhanced Wallpaper"
          >
            <SplitSquareHorizontal size={14} />
            <span>Compare</span>
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={handleExportPack}
            disabled={Boolean(exportStatus)}
            title="Export Mac 16 + 4K Desktop + iPhone Lock + Home Screen as one ZIP"
          >
            {exportStatus ? <Loader2 size={14} className="spin" /> : <Package size={14} />}
            <span>Device Pack</span>
          </button>

          <button
            type="button"
            className="btn-primary"
            onClick={handleExportSingle}
            disabled={Boolean(exportStatus)}
          >
            {exportStatus ? <Loader2 size={14} className="spin" /> : <Download size={14} />}
            <span>Export {device.badge}</span>
          </button>
        </div>
      </header>

      {/* ── Main 3-Pane Studio Workspace ───────────────────────────────────── */}
      <main className="studio-main">
        {/* Left Dock: Source Image, Browser AI Cutout, Styles & Color LUTs */}
        <aside className="panel panel-left">
          <section className="panel-section">
            <div className="section-header">
              <span className="section-title">
                <ImageIcon size={13} /> Source Photo
              </span>
              <span className="section-chip">Drop or Cmd+V</span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload(file);
                e.target.value = "";
              }}
            />

            <button
              type="button"
              className="upload-dropzone"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={16} />
              <div className="upload-text">
                <strong>Upload Any Image</strong>
                <span>{sourceName}</span>
              </div>
            </button>

            <div className="sample-strip">
              {samples.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`sample-thumb ${sourceDataUrl === s.dataUrl ? "active" : ""}`}
                  onClick={() => handleSelectSample(s)}
                  title={`${s.name} — ${s.subtitle}`}
                >
                  <img src={s.dataUrl} alt={s.name} />
                  <span>{s.name.split(" ")[0]}</span>
                </button>
              ))}
            </div>

            {isPortraitSource && (
              <div className="mobile-convert-banner">
                <div className="mobile-convert-title">
                  <Smartphone size={13} />
                  <span>Mobile Wallpaper Detected</span>
                </div>
                <div className="mobile-convert-actions">
                  <button
                    type="button"
                    onClick={() => handleQuickMobileToMac13("mobile-to-mac")}
                  >
                    Seamless Mac 13&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickMobileToMac13("liquid-glass")}
                  >
                    Glass Mac 13&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickMobileToMac13("spatial-aura")}
                  >
                    Aura Mac 13&quot;
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Browser-Native AI Engine Card */}
          <section className="panel-section ai-card">
            <div className="section-header">
              <span className="section-title">
                <Wand2 size={13} /> Browser AI Engine
              </span>
              <span className="ai-badge">100% Local</span>
            </div>

            <div className="palette-row" title="Auto-extracted k-means palette from your image">
              <span className="palette-label">AI Palette</span>
              <div className="palette-swatches">
                {palette.swatches.map((hex, i) => (
                  <span
                    key={`${hex}-${i}`}
                    className="palette-dot"
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
              </div>
            </div>

            {!cutoutImage ? (
              <button
                type="button"
                className="btn-ai"
                onClick={handleRunAiCutout}
                disabled={Boolean(aiStatus)}
              >
                {aiStatus ? <Loader2 size={14} className="spin" /> : <Scissors size={14} />}
                <span>
                  {aiStatus ? aiStatus.phase : "Extract AI Subject (Depth Cutout)"}
                </span>
              </button>
            ) : (
              <div className="cutout-ready-row">
                <button
                  type="button"
                  className={`toggle-chip ${settings.useCutout ? "active" : ""}`}
                  onClick={() => updateSetting("useCutout", !settings.useCutout)}
                >
                  <Check size={13} />
                  <span>
                    {settings.useCutout ? "AI Cutout Active" : "Use Full Frame"}
                  </span>
                </button>
                <span className="cutout-engine-tag">
                  {cutoutEngine === "neural" ? "ISNet AI" : "Fast Edge"}
                </span>
              </div>
            )}

            {aiStatus && (
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${aiStatus.pct}%` }} />
              </div>
            )}
          </section>

          {/* 6 Smart Fit Styles */}
          <section className="panel-section">
            <div className="section-header">
              <span className="section-title">
                <Layers size={13} /> Smart Fit Style
              </span>
              <button
                type="button"
                className="mini-action"
                onClick={handleVibeRemix}
                title="Randomize style & color grade"
              >
                <Shuffle size={12} /> Vibe Dice
              </button>
            </div>

            <div className="style-grid">
              {WALLPAPER_STYLES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  className={`style-card ${settings.style === st.id ? "active" : ""}`}
                  onClick={() => updateSetting("style", st.id)}
                >
                  <div className="style-card-top">
                    <strong>{st.name}</strong>
                  </div>
                  <span>{st.tag}</span>
                </button>
              ))}
            </div>
          </section>

          {/* 7 Pro Color LUTs */}
          <section className="panel-section">
            <div className="section-header">
              <span className="section-title">Color Grade LUT</span>
            </div>
            <div className="lut-grid">
              {COLOR_LUTS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  className={`lut-pill ${settings.lut === l.id ? "active" : ""}`}
                  onClick={() => updateSetting("lut", l.id)}
                >
                  <span
                    className="lut-dot"
                    style={{
                      background: `linear-gradient(135deg, ${l.swatch[0]}, ${l.swatch[1]})`,
                    }}
                  />
                  <span>{l.name}</span>
                </button>
              ))}
            </div>
          </section>
        </aside>

        {/* Center Interactive Stage */}
        <WallpaperStage
          previewCanvas={previewCanvas}
          depthLayerUrl={depthLayerUrl}
          sourceDataUrl={sourceDataUrl}
          device={device}
          showMockup={showMockup}
          compareMode={compareMode}
          homeScreenBlur={homeScreenBlur}
          onDragOffset={handleDragOffset}
          onWheelZoom={handleWheelZoom}
          onResetFraming={handleResetFraming}
          onDropFile={handleFileUpload}
        />

        {/* Right Inspector: Quality Engine, Framing & Export */}
        <aside className="panel panel-right">
          <section className="panel-section spec-card">
            <div className="spec-top">
              <div>
                <div className="spec-device">{device.name}</div>
                <div className="spec-res">{device.resolutionLabel} px</div>
              </div>
              <span className="spec-badge">{upscaleFactor} Upscale</span>
            </div>
            <div className="spec-meta">
              <span>Aspect {device.aspectLabel}</span>
              <span>•</span>
              <span>Focal: {focal.source === "ai-cutout" ? "AI Mask" : "Saliency"}</span>
            </div>
          </section>

          <section className="panel-section">
            <div className="section-header">
              <span className="section-title">
                <SlidersHorizontal size={13} /> Smart Framing
              </span>
              <button type="button" className="mini-action" onClick={handleResetFraming}>
                <RotateCcw size={12} /> Reset
              </button>
            </div>

            <div className="slider-row">
              <div className="slider-label">
                <span>Zoom</span>
                <span>{Math.round(settings.zoom * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.65"
                max="2.1"
                step="0.01"
                value={settings.zoom}
                onChange={(e) => updateSetting("zoom", Number(e.target.value))}
              />
            </div>

            <div className="slider-row">
              <div className="slider-label">
                <span>Ambient Backdrop Blur</span>
                <span>{settings.bgBlur}%</span>
              </div>
              <input
                type="range"
                min="15"
                max="100"
                value={settings.bgBlur}
                onChange={(e) => updateSetting("bgBlur", Number(e.target.value))}
              />
            </div>

            <div className="slider-row">
              <div className="slider-label">
                <span>Subject Rim Glow</span>
                <span>{settings.rimGlow}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.rimGlow}
                onChange={(e) => updateSetting("rimGlow", Number(e.target.value))}
              />
            </div>

            <label className="switch-row">
              <span>Home Screen Companion Blur</span>
              <input
                type="checkbox"
                checked={homeScreenBlur}
                onChange={(e) => setHomeScreenBlur(e.target.checked)}
              />
            </label>
          </section>

          <section className="panel-section">
            <div className="section-header">
              <span className="section-title">Extreme Quality Engine</span>
            </div>

            <div className="slider-row">
              <div className="slider-label">
                <span>Adaptive Sharpness (USM)</span>
                <span>{settings.sharpness}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.sharpness}
                onChange={(e) => updateSetting("sharpness", Number(e.target.value))}
              />
            </div>

            <div className="slider-row">
              <div className="slider-label">
                <span>OLED Edge Vignette</span>
                <span>{settings.vignette}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="85"
                value={settings.vignette}
                onChange={(e) => updateSetting("vignette", Number(e.target.value))}
              />
            </div>

            <div className="slider-row">
              <div className="slider-label">
                <span>35mm Micro-Grain</span>
                <span>{settings.grain}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="45"
                value={settings.grain}
                onChange={(e) => updateSetting("grain", Number(e.target.value))}
              />
            </div>

            <label className="switch-row">
              <span>Anti-Banding 8-bit Dither</span>
              <input
                type="checkbox"
                checked={settings.dither}
                onChange={(e) => updateSetting("dither", e.target.checked)}
              />
            </label>
          </section>

          {showTypographyControls && (
            <section className="panel-section">
              <div className="section-header">
                <span className="section-title">Editorial / Y2K Title</span>
              </div>
              <input
                type="text"
                className="text-input"
                value={settings.title}
                maxLength={20}
                placeholder="Headline (e.g. NEO TOKYO)"
                onChange={(e) => updateSetting("title", e.target.value)}
              />
              <input
                type="text"
                className="text-input"
                value={settings.subtitle}
                maxLength={32}
                placeholder="Subtitle tag"
                onChange={(e) => updateSetting("subtitle", e.target.value)}
              />
            </section>
          )}

          <section className="panel-section">
            <div className="section-header">
              <span className="section-title">Master Export</span>
            </div>

            <div className="format-toggle">
              <button
                type="button"
                className={exportFormat === "png" ? "active" : ""}
                onClick={() => setExportFormat("png")}
              >
                PNG Lossless
              </button>
              <button
                type="button"
                className={exportFormat === "webp" ? "active" : ""}
                onClick={() => setExportFormat("webp")}
              >
                WebP Ultra
              </button>
            </div>

            <button
              type="button"
              className="btn-primary btn-full"
              onClick={handleExportSingle}
              disabled={Boolean(exportStatus)}
            >
              {exportStatus ? <Loader2 size={15} className="spin" /> : <Download size={15} />}
              <span>
                {exportStatus || `Download ${device.resolutionLabel} ${exportFormat.toUpperCase()}`}
              </span>
            </button>

            <button
              type="button"
              className="btn-secondary btn-full"
              onClick={handleExportPack}
              disabled={Boolean(exportStatus)}
            >
              <Package size={15} />
              <span>Export Full 5-Device Pack (.ZIP)</span>
            </button>
          </section>
        </aside>
      </main>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
