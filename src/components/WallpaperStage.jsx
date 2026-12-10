import React, { useEffect, useRef, useState } from "react";
import { Flashlight, Camera, Wifi, BatteryFull, Signal, Move } from "lucide-react";

function getLiveClock() {
  const now = new Date();
  const hours = now.getHours();
  const mins = String(now.getMinutes()).padStart(2, "0");
  const h12 = hours % 12 || 12;
  const weekday = now.toLocaleDateString(undefined, { weekday: "long" });
  const monthDay = now.toLocaleDateString(undefined, { month: "long", day: "numeric" });
  return {
    time24: `${String(hours).padStart(2, "0")}:${mins}`,
    time12: `${h12}:${mins}`,
    dateLabel: `${weekday}, ${monthDay}`,
    shortDay: now.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }),
  };
}

export default function WallpaperStage({
  previewCanvas,
  depthLayerUrl,
  sourceDataUrl,
  device,
  showMockup,
  compareMode,
  homeScreenBlur,
  onDragOffset,
  onWheelZoom,
  onResetFraming,
  onDropFile,
}) {
  const displayCanvasRef = useRef(null);
  const frameRef = useRef(null);
  const dragStateRef = useRef(null);
  const [splitPct, setSplitPct] = useState(50);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [clock, setClock] = useState(getLiveClock);

  useEffect(() => {
    const id = setInterval(() => setClock(getLiveClock()), 30000);
    return () => clearInterval(id);
  }, []);

  // Blit rendered preview canvas into visible DOM canvas
  useEffect(() => {
    const target = displayCanvasRef.current;
    if (!target || !previewCanvas) return;
    if (target.width !== previewCanvas.width || target.height !== previewCanvas.height) {
      target.width = previewCanvas.width;
      target.height = previewCanvas.height;
    }
    const ctx = target.getContext("2d");
    ctx.clearRect(0, 0, target.width, target.height);
    ctx.drawImage(previewCanvas, 0, 0);
  }, [previewCanvas]);

  const handlePointerDown = (e) => {
    if (e.button !== 0 || isDraggingSplit) return;
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      rectW: rect.width,
      rectH: rect.height,
    };
  };

  const handlePointerMove = (e) => {
    if (isDraggingSplit) {
      const rect = frameRef.current?.getBoundingClientRect();
      if (!rect) return;
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPct(Math.max(5, Math.min(95, pct)));
      return;
    }
    const drag = dragStateRef.current;
    if (!drag) return;
    const dx = (e.clientX - drag.startX) / drag.rectW;
    const dy = (e.clientY - drag.startY) / drag.rectH;
    drag.startX = e.clientX;
    drag.startY = e.clientY;
    onDragOffset(dx * 1.4, dy * 1.4);
  };

  const handlePointerUp = () => {
    dragStateRef.current = null;
    setIsDraggingSplit(false);
  };

  const handleWheel = (e) => {
    if (!e.ctrlKey && !e.metaKey && Math.abs(e.deltaY) < 4) return;
    e.preventDefault();
    const delta = -e.deltaY * 0.0012;
    onWheelZoom(delta);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!isDraggingFile) setIsDraggingFile(true);
  };

  const handleDragLeave = () => {
    setIsDraggingFile(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith("image/")) {
      onDropFile(file);
    }
  };

  const isPhone = device.category === "phone";
  const aspectRatio = `${device.width} / ${device.height}`;

  return (
    <div
      className={`stage-viewport ${isDraggingFile ? "drag-active" : ""}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div
        ref={frameRef}
        className={`device-frame ${isPhone ? "device-frame-phone" : "device-frame-screen"}`}
        style={{ aspectRatio }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={onResetFraming}
        onWheel={handleWheel}
        title="Drag to reframe • Scroll to zoom • Double-click to auto-center"
      >
        {/* Rendered AI Wallpaper Canvas */}
        <canvas ref={displayCanvasRef} className="stage-canvas" />

        {/* Before / After Raw Original Compare Overlay */}
        {compareMode && sourceDataUrl && (
          <>
            <div
              className="compare-before-clip"
              style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
            >
              <img src={sourceDataUrl} alt="Original upload" className="compare-before-img" />
              <span className="compare-pill compare-pill-left">Original</span>
            </div>
            <span className="compare-pill compare-pill-right">AI 4K/5K Fit</span>
            <div
              className="compare-divider"
              style={{ left: `${splitPct}%` }}
              onPointerDown={(e) => {
                e.stopPropagation();
                setIsDraggingSplit(true);
              }}
            >
              <div className="compare-knob">
                <Move size={13} />
              </div>
            </div>
          </>
        )}

        {/* Live OS Safe-Zone Mockup Overlays */}
        {showMockup && !compareMode && device.mockup === "mac" && (
          <div className="mockup-overlay mockup-mac">
            <div className="mac-menubar">
              <div className="mac-menu-left">
                <span className="mac-apple"></span>
                <strong>Finder</strong>
                <span>File</span>
                <span>Edit</span>
                <span>View</span>
                <span>Window</span>
              </div>
              {device.hasNotch !== false && device.id !== "studio-5k" && device.id !== "ipad-pro" && (
                <div className="mac-notch" />
              )}
              <div className="mac-menu-right">
                <Wifi size={11} />
                <BatteryFull size={12} />
                <span>{clock.shortDay}</span>
                <span>{clock.time12}</span>
              </div>
            </div>

            {/* Subtle Desktop Icon Safe Column */}
            <div className="mac-desktop-icons">
              <div className="mac-icon-slot" />
              <div className="mac-icon-slot" />
              <div className="mac-icon-slot" />
            </div>

            {/* Frosted macOS Dock */}
            <div className="mac-dock">
              {["#38bdf8", "#a855f7", "#f43f5e", "#22c55e", "#f59e0b", "#6366f1", "#ec4899", "#14b8a6"].map(
                (col, idx) => (
                  <span key={idx} className="mac-dock-app" style={{ background: col }} />
                )
              )}
            </div>
          </div>
        )}

        {showMockup && !compareMode && device.mockup === "desktop" && (
          <div className="mockup-overlay mockup-desktop">
            <div className="win-icons">
              <div className="mac-icon-slot" />
              <div className="mac-icon-slot" />
            </div>
            <div className="win-taskbar">
              <div className="win-taskbar-center">
                {["#38bdf8", "#f59e0b", "#22c55e", "#a855f7", "#ef4444"].map((col, idx) => (
                  <span key={idx} className="win-app-dot" style={{ background: col }} />
                ))}
              </div>
              <div className="win-tray">
                <Wifi size={11} />
                <span>{clock.time12}</span>
              </div>
            </div>
          </div>
        )}

        {showMockup && !compareMode && device.mockup === "iphone" && (
          <div className="mockup-overlay mockup-iphone">
            <div className="ios-statusbar">
              <span>{clock.time12}</span>
              <div className="ios-island" />
              <div className="ios-status-icons">
                <Signal size={11} />
                <Wifi size={11} />
                <BatteryFull size={12} />
              </div>
            </div>

            {!homeScreenBlur ? (
              <>
                <div className="ios-lock-clock">
                  <div className="ios-lock-date">{clock.dateLabel}</div>
                  <div className="ios-lock-time">{clock.time24}</div>
                </div>

                {/* True iOS Depth Effect foreground subject rendered ABOVE the clock */}
                {depthLayerUrl && (
                  <img
                    src={depthLayerUrl}
                    alt=""
                    className="ios-depth-foreground"
                    draggable={false}
                  />
                )}

                <div className="ios-lock-bottom">
                  <div className="ios-lock-btn">
                    <Flashlight size={15} />
                  </div>
                  <div className="ios-lock-btn">
                    <Camera size={15} />
                  </div>
                </div>
              </>
            ) : (
              <div className="ios-homescreen-grid">
                {Array.from({ length: 16 }).map((_, i) => (
                  <div key={i} className="ios-app-tile" />
                ))}
              </div>
            )}

            <div className="ios-home-bar" />
          </div>
        )}
      </div>

      {/* Subtle Floating Canvas HUD */}
      <div className="stage-hud">
        <span>{device.name}</span>
        <span className="hud-sep">•</span>
        <span className="hud-mono">{device.resolutionLabel}</span>
        <span className="hud-sep">•</span>
        <span>Drag to frame • Double-click reset</span>
      </div>

      {isDraggingFile && (
        <div className="stage-drop-scrim">
          <div className="stage-drop-card">Drop image to transform into 4K / 5K Wallpaper</div>
        </div>
      )}
    </div>
  );
}
