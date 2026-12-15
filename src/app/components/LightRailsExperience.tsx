import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Download, Maximize2, Minimize2, Pause, Play, Share2, SlidersHorizontal, X } from "lucide-react";

type PatternMode = "auto" | "question" | "spread" | "poster" | "promo" | "off";
type RailMode = "fan" | "rays" | "rings" | "spiral" | "grid" | "wave";
type MotionMode = "trails" | "solid" | "pulse";
type TemplateId =
  | "comb-fan"
  | "waist-arch"
  | "horizon"
  | "tiles"
  | "ring-coil"
  | "cosmos"
  | "bud-field"
  | "ascii-rain"
  | "checkmate"
  | "grid-burst"
  | "echo-path"
  | "rays-from-focus"
  | "sine-warped-fan"
  | "beams"
  | "spiral"
  | "shape-shifter"
  | "sunburst";

interface LightRailsExperienceProps {
  onBack: () => void;
}

interface RailSettings {
  mode: RailMode;
  motion: MotionMode;
  count: number;
  warpA: number;
  warpB: number;
  baseWidth: number;
  flareSpan: number;
  flareCurve: number;
  coreHeat: number;
  strokeWidth: number;
  outerEdge: number;
  seamWidth: number;
  speed: number;
  glow: number;
  grain: number;
}

const PATTERNS: Array<{ value: PatternMode; label: string }> = [
  { value: "auto", label: "Reel, play all" },
  { value: "question", label: "Question bar" },
  { value: "spread", label: "Brand spread" },
  { value: "poster", label: "Poster pair" },
  { value: "promo", label: "Build an agent promo" },
  { value: "off", label: "Off, pattern only" },
];

const TEMPLATES: Array<{ id: TemplateId; mode: RailMode; label: string; patch?: Partial<RailSettings> }> = [
  { id: "comb-fan", mode: "fan", label: "comb-fan", patch: { count: 3.4, flareCurve: 1.75 } },
  { id: "waist-arch", mode: "wave", label: "waist-arch", patch: { count: 4.6, warpA: 0.9, flareSpan: 1.2 } },
  { id: "horizon", mode: "rays", label: "horizon", patch: { count: 2.8, warpB: 1.45, flareSpan: 0.82 } },
  { id: "tiles", mode: "grid", label: "tiles", patch: { count: 7.2, strokeWidth: 0.18 } },
  { id: "ring-coil", mode: "rings", label: "ring-coil", patch: { count: 5.8, warpA: 0.2, glow: 0.35 } },
  { id: "cosmos", mode: "spiral", label: "cosmos", patch: { count: 7.4, flareCurve: 3.2, glow: 0.45 } },
  { id: "bud-field", mode: "rings", label: "bud-field", patch: { count: 9.2, strokeWidth: 0.2, warpA: 1.2 } },
  { id: "ascii-rain", mode: "grid", label: "ascii-rain", patch: { count: 12, speed: 1.2, grain: 0.14 } },
  { id: "checkmate", mode: "grid", label: "checkmate", patch: { count: 6, warpA: -0.25, outerEdge: 1.2 } },
  { id: "grid-burst", mode: "grid", label: "grid-burst", patch: { count: 10.5, warpB: 0.75 } },
  { id: "echo-path", mode: "wave", label: "echo-path", patch: { count: 8, flareCurve: 2.6, speed: 0.48 } },
  { id: "rays-from-focus", mode: "rays", label: "rays-from-focus", patch: { count: 5.4, flareSpan: 1.5 } },
  { id: "sine-warped-fan", mode: "wave", label: "sine-warped-fan", patch: { count: 5.8, flareCurve: 3.8 } },
  { id: "beams", mode: "rays", label: "beams", patch: { count: 2.2, strokeWidth: 0.28, glow: 0.55 } },
  { id: "spiral", mode: "spiral", label: "spiral", patch: { count: 4.5, flareCurve: 2.9 } },
  { id: "shape-shifter", mode: "wave", label: "shape-shifter", patch: { count: 6.6, warpA: 1.45, warpB: 0.65 } },
  { id: "sunburst", mode: "rays", label: "sunburst", patch: { count: 11.5, flareSpan: 2, coreHeat: 0.86 } },
];

const THEME_PRESETS = [
  { name: "ember", colors: ["#ff4a00", "#8a63ff", "#214aff"] },
  { name: "silk", colors: ["#ffd7ec", "#8a63ff", "#00a4ff"] },
  { name: "projector", colors: ["#fff8c7", "#ff574d", "#3b5bff"] },
  { name: "horizon", colors: ["#ff9a3c", "#ef4eff", "#2658ff"] },
  { name: "arcs", colors: ["#f8f0df", "#ff6b35", "#6d5dfc"] },
  { name: "luma", colors: ["#defcff", "#73fbd3", "#7b61ff"] },
];

const DEFAULT_SETTINGS: RailSettings = {
  mode: "fan",
  motion: "trails",
  count: 3.4,
  warpA: 0.5,
  warpB: 1,
  baseWidth: 0.165,
  flareSpan: 0.535,
  flareCurve: 1.75,
  coreHeat: 0.62,
  strokeWidth: 0.12,
  outerEdge: 0.7,
  seamWidth: 0.055,
  speed: 0.72,
  glow: 0.22,
  grain: 0.06,
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function mixColor(a: string, b: string, t: number) {
  const ah = a.replace("#", "");
  const bh = b.replace("#", "");
  const ar = parseInt(ah.slice(0, 2), 16);
  const ag = parseInt(ah.slice(2, 4), 16);
  const ab = parseInt(ah.slice(4, 6), 16);
  const br = parseInt(bh.slice(0, 2), 16);
  const bg = parseInt(bh.slice(2, 4), 16);
  const bb = parseInt(bh.slice(4, 6), 16);
  return `rgb(${Math.round(ar + (br - ar) * t)}, ${Math.round(ag + (bg - ag) * t)}, ${Math.round(ab + (bb - ab) * t)})`;
}

function colorAt(colors: string[], t: number) {
  const wrapped = ((t % 1) + 1) % 1;
  const scaled = wrapped * colors.length;
  const index = Math.floor(scaled) % colors.length;
  const next = (index + 1) % colors.length;
  return mixColor(colors[index], colors[next], scaled - index);
}

function SliderRow({
  label,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="lr-row">
      <span>{label}</span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(parseFloat(event.target.value))}
      />
      <output>{value.toFixed(step < 0.01 ? 3 : step < 0.1 ? 2 : 1)}</output>
    </label>
  );
}

function drawRails(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  settings: RailSettings,
  colors: string[],
) {
  ctx.fillStyle = "#050505";
  ctx.fillRect(0, 0, width, height);

  const cx = width * (0.5 + (settings.warpA - 0.5) * 0.18);
  const cy = height * (1.08 + (settings.warpB - 1) * 0.28);
  const railCount = Math.max(2, Math.round(settings.count * 3.2));
  const span = Math.PI * (0.18 + settings.flareSpan * 0.28);
  const phase = settings.motion === "solid" ? 0 : time * settings.speed;
  const pulse = settings.motion === "pulse" ? 0.66 + Math.sin(time * 4.2) * 0.22 : 1;

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";

  for (let i = 0; i < railCount; i += 1) {
    const p = railCount === 1 ? 0.5 : i / (railCount - 1);
    const offset = (p - 0.5) * 2;
    const shimmer = Math.sin(time * 1.7 + i * 1.31) * settings.grain;
    const hue = colorAt(colors, p * 0.7 + phase * 0.12 + shimmer);
    const alpha = clamp((1 - Math.abs(offset) * settings.outerEdge) * pulse, 0.16, 1);
    const lw = Math.max(2, Math.min(width, height) * (0.008 + settings.strokeWidth * 0.045));

    ctx.strokeStyle = hue;
    ctx.shadowColor = hue;
    ctx.shadowBlur = Math.min(width, height) * (0.018 + settings.glow * 0.07);
    ctx.globalAlpha = alpha * (0.58 + settings.coreHeat * 0.38);
    ctx.lineWidth = lw * (1.4 + settings.baseWidth * 4);

    ctx.beginPath();
    if (settings.mode === "rings") {
      const radius = Math.min(width, height) * (0.14 + p * 0.7 + Math.sin(phase + p * 5) * 0.025);
      ctx.ellipse(cx, height * 0.54, radius * (1.35 + settings.warpA), radius * 0.5, 0, 0, Math.PI * 2);
    } else if (settings.mode === "spiral") {
      for (let s = 0; s < 190; s += 1) {
        const t = s / 189;
        const a = t * Math.PI * (4.5 + settings.flareCurve) + offset * 0.42 + phase;
        const r = Math.min(width, height) * (0.03 + t * 0.48);
        const x = width * 0.5 + Math.cos(a) * r * (1.25 + settings.warpA * 0.2);
        const y = height * 0.52 + Math.sin(a) * r * 0.78;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    } else if (settings.mode === "grid") {
      const x = width * (0.16 + p * 0.68);
      ctx.moveTo(x + Math.sin(time + i) * 18, height * 0.12);
      ctx.lineTo(width * 0.5 + offset * 28, height * 0.9);
    } else {
      const angle = -Math.PI / 2 + offset * span;
      for (let s = 0; s < 90; s += 1) {
        const t = s / 89;
        const bend = Math.sin(t * Math.PI) * settings.flareCurve * 0.08;
        const wave = settings.mode === "wave" ? Math.sin(t * 9 + phase * 3 + i) * 0.08 : 0;
        const ray = settings.mode === "rays" ? offset * 0.18 * t : 0;
        const dist = Math.min(width, height) * (0.08 + t * 1.1);
        const x = cx + Math.cos(angle + bend + wave + ray) * dist;
        const y = cy + Math.sin(angle + bend + wave) * dist;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    ctx.globalAlpha = alpha * 0.3;
    ctx.lineWidth = Math.max(1, lw * 0.36);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
  }

  const glow = ctx.createRadialGradient(width * 0.5, height * 0.78, 0, width * 0.5, height * 0.78, Math.min(width, height) * 0.6);
  glow.addColorStop(0, `rgba(255,255,255,${0.1 + settings.coreHeat * 0.14})`);
  glow.addColorStop(0.45, "rgba(138,99,255,0.08)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = 1;
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

export function LightRailsExperience({ onBack }: LightRailsExperienceProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [settings, setSettings] = useState<RailSettings>(DEFAULT_SETTINGS);
  const [pattern, setPattern] = useState<PatternMode>("auto");
  const [themeIndex, setThemeIndex] = useState(0);
  const [showCards, setShowCards] = useState(true);
  const [showControls, setShowControls] = useState(true);
  const [paused, setPaused] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const [activeTemplate, setActiveTemplate] = useState<TemplateId>("comb-fan");
  const [openPopover, setOpenPopover] = useState<"rate" | "share" | "export" | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editingText, setEditingText] = useState(false);
  const [showMockup, setShowMockup] = useState(false);
  const [pathPoints, setPathPoints] = useState([
    { x: 24, y: 78 },
    { x: 34, y: 26 },
    { x: 62, y: 72 },
    { x: 76, y: 20 },
  ]);

  const theme = THEME_PRESETS[themeIndex];
  const visiblePattern = pattern === "auto" ? (Math.floor(Date.now() / 4500) % 4 === 0 ? "poster" : "spread") : pattern;
  const stageClassName = `lr-stage-shell ${immersive ? "is-immersive" : ""}`;

  const updateSetting = useCallback(<K extends keyof RailSettings>(key: K, value: RailSettings[K]) => {
    setSettings((current) => ({ ...current, [key]: value }));
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0 });
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (immersive) setImmersive(false);
        else onBack();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [immersive, onBack]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frame = 0;
    let start = performance.now();
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(2, Math.round(rect.width * dpr));
      canvas.height = Math.max(2, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const render = (now: number) => {
      if (!paused) {
        const rect = canvas.getBoundingClientRect();
        drawRails(ctx, rect.width, rect.height, (now - start) / 1000, settings, theme.colors);
      } else {
        start += 16;
      }
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [paused, settings, theme.colors]);

  const downloadStill = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = "light-rails.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const downloadSettings = () => {
    const payload = JSON.stringify({ pattern, showCards, theme: theme.name, settings }, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const link = document.createElement("a");
    link.download = "light-rails-settings.json";
    link.href = URL.createObjectURL(blob);
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 2200);
  };

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: "Light Rails", text: "A generative light rail study embedded in Italus." });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        showToast("Link copied.");
      }
    } catch {
      showToast("Share cancelled.");
    }
  };

  const dragPathPoint = (index: number, event: React.PointerEvent<HTMLButtonElement>) => {
    const stage = event.currentTarget.closest(".lr-stage");
    if (!(stage instanceof HTMLElement)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const move = (moveEvent: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      const x = clamp(((moveEvent.clientX - rect.left) / rect.width) * 100, 6, 94);
      const y = clamp(((moveEvent.clientY - rect.top) / rect.height) * 100, 6, 94);
      setPathPoints((points) => points.map((point, pointIndex) => pointIndex === index ? { x, y } : point));
      setSettings((current) => ({
        ...current,
        warpA: clamp(0.5 + (x - 50) / 40, -1.5, 3),
        warpB: clamp(1 + (y - 50) / 70, 0, 3),
      }));
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop, { once: true });
    window.addEventListener("pointercancel", stop, { once: true });
  };

  const scene = useMemo(() => {
    if (!showCards || visiblePattern === "off") return null;
    if (visiblePattern === "question") {
      return (
        <div className="lr-question">
          <p>Lorem ipsum dolor</p>
          <h2 contentEditable={editingText} suppressContentEditableWarning>How do I give my agent lasting memory?</h2>
        </div>
      );
    }
    if (visiblePattern === "poster") {
      return (
        <div className="lr-posters" aria-hidden="true">
          <article><h3>Agents and<br />Their Toolset</h3><span>dinesh.com</span><div /></article>
          <article className="dark"><h3>Trace every<br />action</h3><span>dinesh.com</span><div /></article>
        </div>
      );
    }
    if (visiblePattern === "promo") {
      return (
        <div className="lr-promo">
          <div className="lr-code">CONST AGENT = AWAIT DINESH.AGENTS.CREATE(&#123;<br />TOOLS: [REPO, BROWSER, SHELL],<br />STREAM: TRUE<br />&#125;)</div>
          <div>
            <h2>Build an agent that does the boring parts</h2>
            <p>Point it at a codebase and watch the first pass take shape.</p>
            <button type="button">Sign up →</button>
          </div>
        </div>
      );
    }
    return (
      <div className="lr-spread">
          <p contentEditable={editingText} suppressContentEditableWarning>MAXIMISE<br />YOUR AGENT.</p>
          <h2 contentEditable={editingText} suppressContentEditableWarning>LET'S BUILD ONE</h2>
        <div className="lr-spread-grid">
          <span>SPIN UP AGENTS IN ONE AFTERNOON</span>
          <span>HAND OVER THE BUSYWORK TO AGENTS</span>
          <span>DEPLOY YOUR AGENT WHERE IT WORKS</span>
        </div>
      </div>
    );
  }, [showCards, visiblePattern]);

  return (
    <main className="light-rails-experience" aria-label="Light Rails generative pattern studio">
      <header className="lr-topbar">
        <button type="button" className="lr-icon-btn" onClick={onBack} aria-label="Back to portfolio">
          <ArrowLeft size={16} />
        </button>
        <div>
          <strong>Light Rails</strong>
          <span>by Italus</span>
        </div>
        <div className="lr-top-actions">
          <button type="button" onClick={() => setOpenPopover((value) => value === "rate" ? null : "rate")}>Rate</button>
          <button type="button" onClick={() => setOpenPopover((value) => value === "share" ? null : "share")}><Share2 size={13} /> Share</button>
          <button type="button" className="lr-export" onClick={() => setOpenPopover((value) => value === "export" ? null : "export")}><Download size={13} /> Export</button>
        </div>
        {openPopover && (
          <div className="lr-popover" role="dialog" aria-label={`${openPopover} panel`}>
            {openPopover === "rate" && (
              <>
                <p>How does this pattern studio feel?</p>
                <div className="lr-stars" aria-label="Rating options">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button key={star} type="button" onClick={() => showToast(`Thanks for the ${star} star note.`)}>★</button>
                  ))}
                </div>
                <textarea aria-label="Optional feedback" placeholder="Optional note" />
                <button type="button" className="lr-popover-primary" onClick={() => { setOpenPopover(null); showToast("Feedback saved locally for this session."); }}>Done</button>
              </>
            )}
            {openPopover === "share" && (
              <>
                <p>Share the current frame or copy the local link.</p>
                <button type="button" onClick={share}>Use system share</button>
                <button type="button" onClick={async () => { await navigator.clipboard.writeText(window.location.href); showToast("Link copied."); }}>Copy link</button>
              </>
            )}
            {openPopover === "export" && (
              <>
                <p>Export from the live canvas.</p>
                <button type="button" onClick={() => { downloadStill(); setOpenPopover(null); showToast("PNG still exported."); }}>PNG still</button>
                <button type="button" onClick={() => { downloadSettings(); setOpenPopover(null); showToast("JSON settings exported."); }}>JSON settings</button>
                <button type="button" disabled>WebM 6s</button>
                <button type="button" disabled>MP4 6s</button>
                <button type="button" disabled>GIF 3s</button>
              </>
            )}
          </div>
        )}
        {toast && <div className="lr-toast" role="status">{toast}</div>}
      </header>

      <section className={stageClassName}>
        <aside className="lr-panel lr-looks" aria-label="Looks">
          <h2>✦ Looks</h2>
          <h3>THEME PRESETS</h3>
          <div className="lr-orbs">
            {THEME_PRESETS.map((preset, index) => (
              <button
                key={preset.name}
                type="button"
                aria-label={preset.name}
                className={index === themeIndex ? "is-active" : ""}
                style={{ background: `linear-gradient(135deg, ${preset.colors.join(", ")})` }}
                onClick={() => setThemeIndex(index)}
              />
            ))}
          </div>
          <h3>TEMPLATES</h3>
          <div className="lr-template-grid">
            {TEMPLATES.map((template) => (
              <button
                key={template.id}
                type="button"
                className={activeTemplate === template.id ? "is-active" : ""}
                onClick={() => {
                  setActiveTemplate(template.id);
                  setSettings((current) => ({ ...current, mode: template.mode, ...template.patch }));
                }}
              >
                <span className={`lr-mini lr-mini-${template.mode}`} />
                {template.label}
              </button>
            ))}
          </div>
          <h3>GRADIENT COLOURS</h3>
          <div className="lr-stops">
            {theme.colors.map((color) => <span key={color} style={{ backgroundColor: color }} />)}
          </div>
        </aside>

        <div className={`lr-stage ${showMockup ? "is-mockup" : ""}`} aria-live="off">
          {showMockup && <div className="lr-board-layer" aria-hidden="true" />}
          <canvas ref={canvasRef} role="img" aria-label="Animated light-rail pattern preview" />
          {scene}
          <div className="lr-stage-frame" aria-hidden="true" />
          {(activeTemplate === "shape-shifter" || activeTemplate === "echo-path") && pathPoints.map((point, index) => (
            <button
              key={index}
              type="button"
              className="lr-handle"
              style={{ left: `${point.x}%`, top: `${point.y}%` }}
              title={`path point ${index + 1}`}
              aria-label={`Drag path point ${index + 1}`}
              onPointerDown={(event) => dragPathPoint(index, event)}
            />
          ))}
          <div className="lr-stage-controls">
            <button type="button" className="lr-icon-btn" onClick={() => setPaused((value) => !value)} aria-label={paused ? "Play animation" : "Pause animation"}>
              {paused ? <Play size={14} /> : <Pause size={14} />}
            </button>
            <label>
              Pattern
              <select aria-label="Pattern / card scene" value={pattern} onChange={(event) => setPattern(event.target.value as PatternMode)}>
                {PATTERNS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            <label className="lr-switch">
              UI
              <button
                type="button"
                aria-pressed={showCards}
                aria-label="Show or hide the card UI overlay"
                onClick={() => setShowCards((value) => !value)}
              >
                <span />
              </button>
            </label>
            <label className="lr-switch">
              Mockup
              <button
                type="button"
                aria-pressed={showMockup}
                aria-label="Project the canvas onto a billboard mockup"
                onClick={() => setShowMockup((value) => !value)}
              >
                <span />
              </button>
            </label>
            <button type="button" onClick={() => setEditingText((value) => !value)}>
              {editingText ? "Done" : "Edit text"}
            </button>
            <button type="button" className="lr-icon-btn" onClick={() => setImmersive((value) => !value)} aria-label={immersive ? "Exit immersive view" : "Enter immersive view"}>
              {immersive ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
          </div>
        </div>

        <aside className={`lr-panel lr-rails ${showControls ? "" : "is-hidden"}`} aria-label="Rails controls">
          <div className="lr-panel-head">
            <h2>✦ Rails</h2>
            <button type="button" onClick={() => setShowControls(false)} aria-label="Hide controls panel"><X size={14} /></button>
          </div>
          <h3>SHAPE</h3>
          <label className="lr-select-row">
            motion
            <select aria-label="motion" value={settings.motion} onChange={(event) => updateSetting("motion", event.target.value as MotionMode)}>
              <option value="trails">Trails, run in, sweep, run out, loop</option>
              <option value="solid">Solid, colours loop, always lit</option>
              <option value="pulse">Pulse (measured clip)</option>
            </select>
          </label>
          <SliderRow label="warp A" min={-1.5} max={3} step={0.001} value={settings.warpA} onChange={(value) => updateSetting("warpA", value)} />
          <SliderRow label="warp B" min={0} max={3} step={0.001} value={settings.warpB} onChange={(value) => updateSetting("warpB", value)} />
          <SliderRow label="base width" min={0} max={1} step={0.001} value={settings.baseWidth} onChange={(value) => updateSetting("baseWidth", value)} />
          <SliderRow label="flare span" min={0} max={2} step={0.001} value={settings.flareSpan} onChange={(value) => updateSetting("flareSpan", value)} />
          <SliderRow label="flare curve" min={0.2} max={4} step={0.001} value={settings.flareCurve} onChange={(value) => updateSetting("flareCurve", value)} />
          <h3>LINES</h3>
          <SliderRow label="count" min={1} max={30} step={0.1} value={settings.count} onChange={(value) => updateSetting("count", value)} />
          <SliderRow label="core heat" min={0} max={1} step={0.001} value={settings.coreHeat} onChange={(value) => updateSetting("coreHeat", value)} />
          <SliderRow label="stroke width" min={0.12} max={1} step={0.001} value={settings.strokeWidth} onChange={(value) => updateSetting("strokeWidth", value)} />
          <SliderRow label="outer edge" min={0.2} max={2} step={0.001} value={settings.outerEdge} onChange={(value) => updateSetting("outerEdge", value)} />
          <SliderRow label="seam width" min={0.005} max={0.3} step={0.001} value={settings.seamWidth} onChange={(value) => updateSetting("seamWidth", value)} />
          <h3>LOOK</h3>
          <SliderRow label="run speed" min={0} max={4} step={0.01} value={settings.speed} onChange={(value) => updateSetting("speed", value)} />
          <SliderRow label="grain" min={0} max={0.25} step={0.001} value={settings.grain} onChange={(value) => updateSetting("grain", value)} />
          <SliderRow label="glow" min={0} max={1.5} step={0.001} value={settings.glow} onChange={(value) => updateSetting("glow", value)} />
        </aside>
      </section>

      {!showControls && (
        <button type="button" className="lr-floating-rails" onClick={() => setShowControls(true)}>
          <SlidersHorizontal size={14} />
          Rails
        </button>
      )}
    </main>
  );
}

export default LightRailsExperience;
