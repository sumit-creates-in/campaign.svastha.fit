import { forwardRef, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";

/**
 * Full-screen before/after viewer for the Master Class photo strip
 * (Sumit, 15 Dec 2026: "pop out … scroll in the bigger image … swipe through …
 * background transparent blur").
 *
 * No extra library: one pointer-events handler does it all, so the gestures
 * never fight each other.
 *  - Not zoomed: drag sideways = next / previous member (wraps round),
 *    drag down = close, tap outside the photos = close.
 *  - Pinch, double-tap, mouse wheel or the +/− buttons zoom (1×–4×). Both
 *    photos zoom and pan together, so the same spot can be compared.
 *  - Zoomed: a drag pans the photos; it never changes the member.
 * Only UI words here (counter, Close, zoom hints): no claims.
 */

export type ViewerItem = {
  name: string;
  beforeImage: string;
  afterImage: string;
  /** Sharper file for the viewer only; the strip keeps its small one. */
  beforeImageLarge?: string;
  afterImageLarge?: string;
  beforeWeight?: number;
  afterWeight?: number;
};

type Props = {
  items: ViewerItem[];
  index: number;
  onIndexChange: (i: number) => void;
  /** Close by X / Esc / tap outside / swipe down. The parent pops the history entry. */
  onRequestClose: () => void;
};

const MAX_ZOOM = 4;
const DOUBLE_TAP_ZOOM = 2.5;
const LABEL_H = 30; // label chip under each photo, incl. its margin
const DEFAULT_RATIO = 4 / 3; // height / width until a photo has loaded

type Size = { w: number; h: number };
type Geometry = { stacked: boolean; gap: number; W: number; H: number; sizes: [Size, Size] };
type Zoom = { s: number; x: number; y: number };
type Mode = "idle" | "pending" | "pan" | "swipe" | "dismiss" | "pinch" | "ignore";

const fit = (W: number, H: number, r: number): Size =>
  W * r <= H ? { w: W, h: W * r } : { w: H / r, h: H };

/**
 * Side by side or stacked? Side by side reads best for the tall phone photos
 * most members uploaded and makes comparing easy. On a narrow phone a 3:4 or
 * square photo gets small side by side, so we stack (before on top) when that
 * makes the smaller of the two photos at least 25% bigger.
 */
function layoutFor(w: number, h: number, rB: number, rA: number): Geometry {
  const gap = w < 640 ? 8 : 16;
  const side = { W: (w - gap) / 2, H: h - LABEL_H };
  const stack = { W: w, H: (h - 2 * LABEL_H - gap) / 2 };
  const minArea = (g: { W: number; H: number }) =>
    Math.min(...[rB, rA].map((r) => {
      const f = fit(g.W, g.H, r);
      return f.w * f.h;
    }));
  const stacked = w < 640 && stack.H > 80 && minArea(stack) > 1.25 * minArea(side);
  const g = stacked ? stack : side;
  const sizes: [Size, Size] = [fit(g.W, g.H, rB), fit(g.W, g.H, rA)];
  return { stacked, gap, W: g.W, H: Math.max(sizes[0].h, sizes[1].h), sizes };
}

const kgLost = (t: ViewerItem) =>
  t.beforeWeight && t.afterWeight ? +(t.beforeWeight - t.afterWeight).toFixed(1) : null;

const IconButton = forwardRef<
  HTMLButtonElement,
  { label: string; onClick: () => void; disabled?: boolean; className?: string; children: ReactNode }
>(({ label, onClick, disabled, className = "", children }, ref) => (
  <button
    ref={ref}
    type="button"
    aria-label={label}
    title={label}
    onClick={onClick}
    disabled={disabled}
    aria-disabled={disabled || undefined}
    className={`no-heartbeat flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-35 ${className}`}
  >
    {children}
  </button>
));
IconButton.displayName = "IconButton";

/** Small file at once (usually already in the browser cache), sharp file on top when it arrives. */
const Photo = ({
  small,
  large,
  alt,
  onRatio,
}: {
  small: string;
  large?: string;
  alt: string;
  onRatio: (src: string, r: number) => void;
}) => {
  const [largeReady, setLargeReady] = useState(false);
  const report = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.naturalWidth) onRatio(img.getAttribute("src") || "", img.naturalHeight / img.naturalWidth);
  };
  const cls = "pointer-events-none absolute inset-0 h-full w-full select-none object-contain";
  return (
    <>
      <img src={small} alt={alt} draggable={false} decoding="async" className={cls} onLoad={report} />
      {large && large !== small && (
        <img
          src={large}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className={`${cls} transition-opacity duration-200 ${largeReady ? "opacity-100" : "opacity-0"}`}
          onLoad={(e) => {
            report(e);
            setLargeReady(true);
          }}
        />
      )}
    </>
  );
};

export const BeforeAfterViewer = ({ items, index, onIndexChange, onRequestClose }: Props) => {
  const n = items.length;
  const item = items[index];

  const rootRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const panelRefs = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const layerRefs = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const closeRef = useRef<HTMLButtonElement>(null);

  const [stage, setStage] = useState<Size>({ w: 0, h: 0 });
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const [zoomed, setZoomed] = useState(false);
  const [atMax, setAtMax] = useState(false);
  const [enter, setEnter] = useState<"" | "next" | "prev">("");
  const [coarse] = useState(
    () => typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches,
  );
  const reduced = useRef(
    typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );

  const zoom = useRef<Zoom>({ s: 1, x: 0, y: 0 });
  const geomRef = useRef<Geometry | null>(null);

  const addRatio = useCallback((src: string, r: number) => {
    if (!src || !isFinite(r) || r <= 0) return;
    setRatios((prev) => (prev[src] && Math.abs(prev[src] - r) < 0.001 ? prev : { ...prev, [src]: r }));
  }, []);

  const ratioOf = (small: string, large?: string) =>
    (large && ratios[large]) || ratios[small] || DEFAULT_RATIO;

  const geom =
    stage.w > 0 && stage.h > 0
      ? layoutFor(
          stage.w,
          stage.h,
          ratioOf(item.beforeImage, item.beforeImageLarge),
          ratioOf(item.afterImage, item.afterImageLarge),
        )
      : null;
  geomRef.current = geom;

  // ── Zoom helpers (DOM writes, no re-render while a finger moves) ──
  const clampZoom = (z: Zoom): Zoom => {
    const g = geomRef.current;
    const s = Math.min(MAX_ZOOM, Math.max(1, z.s));
    if (!g || s <= 1.001) return { s: 1, x: 0, y: 0 };
    const maxX = Math.max(0, ...g.sizes.map((p) => (s * p.w - g.W) / 2));
    const maxY = Math.max(0, ...g.sizes.map((p) => (s * p.h - g.H) / 2));
    return { s, x: Math.min(maxX, Math.max(-maxX, z.x)), y: Math.min(maxY, Math.max(-maxY, z.y)) };
  };

  const applyZoom = (z: Zoom, animate: boolean) => {
    zoom.current = z;
    for (const ref of layerRefs) {
      const el = ref.current;
      if (!el) continue;
      el.style.transition = animate && !reduced.current ? "transform 220ms ease-out" : "none";
      el.style.transform = `translate3d(${z.x}px, ${z.y}px, 0) scale(${z.s})`;
    }
    setZoomed(z.s > 1.01);
    setAtMax(z.s >= MAX_ZOOM - 0.01);
  };

  /** A screen point as an offset from the centre of the photo panel it is over (or the nearest). */
  const panelPoint = (cx: number, cy: number) => {
    let best: DOMRect | null = null;
    let bestD = Infinity;
    for (const ref of panelRefs) {
      const r = ref.current?.getBoundingClientRect();
      if (!r) continue;
      const dx = Math.max(r.left - cx, 0, cx - r.right);
      const dy = Math.max(r.top - cy, 0, cy - r.bottom);
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = r;
      }
    }
    if (!best) return { x: 0, y: 0 };
    return { x: cx - (best.left + best.width / 2), y: cy - (best.top + best.height / 2) };
  };

  /** Zoom to `s`, keeping the photo spot under screen point (cx, cy) where it is. */
  const zoomAt = (s: number, cx: number | null, cy: number | null, animate: boolean) => {
    const z = zoom.current;
    const p = cx === null || cy === null ? { x: 0, y: 0 } : panelPoint(cx, cy);
    const c = { x: (p.x - z.x) / z.s, y: (p.y - z.y) / z.s };
    applyZoom(clampZoom({ s, x: p.x - s * c.x, y: p.y - s * c.y }), animate);
  };

  const zoomBy = (f: number) => zoomAt(zoom.current.s * f, null, null, true);
  const resetZoom = (animate: boolean) => applyZoom({ s: 1, x: 0, y: 0 }, animate);

  const setTrack = (x: number, y: number, animate: boolean) => {
    const el = trackRef.current;
    if (el) {
      el.style.transition = animate && !reduced.current ? "transform 200ms ease-out" : "none";
      el.style.transform = x || y ? `translate3d(${x}px, ${y}px, 0)` : "";
    }
    const bd = backdropRef.current;
    if (bd) {
      bd.style.transition = animate && !reduced.current ? "opacity 200ms ease-out" : "none";
      bd.style.opacity = y > 0 ? String(Math.max(0.35, 1 - y / 450)) : "";
    }
  };

  // Latest index, so quick key presses never skip a step before React re-renders.
  const indexRef = useRef(index);
  indexRef.current = index;
  const go = useCallback(
    (dir: 1 | -1) => {
      if (n < 2) return;
      setTrack(0, 0, false);
      setEnter(dir > 0 ? "next" : "prev");
      const next = (indexRef.current + dir + n) % n;
      indexRef.current = next;
      onIndexChange(next);
    },
     
    [n, onIndexChange],
  );

  // New member: start un-zoomed.
  useLayoutEffect(() => {
    resetZoom(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // Stage size (rotation, window resize). The zoom is kept inside the new bounds.
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setStage((prev) => (prev.w === r.width && prev.h === r.height ? prev : { w: r.width, h: r.height }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useLayoutEffect(() => {
    applyZoom(clampZoom(zoom.current), false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geom?.W, geom?.H, geom?.stacked]);

  // Sharper files: this member and the two next to it, only while the viewer is open.
  useEffect(() => {
    const keep: HTMLImageElement[] = [];
    for (const d of [0, 1, -1]) {
      const t = items[(index + d + n) % n];
      for (const src of [t.beforeImageLarge || t.beforeImage, t.afterImageLarge || t.afterImage]) {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => addRatio(src, img.naturalHeight / img.naturalWidth);
        img.src = src;
        keep.push(img);
      }
    }
    return () => keep.forEach((img) => (img.onload = null));
  }, [index, items, n, addRatio]);

  // Lock page scroll without the page shifting sideways: keep the scrollbar's
  // space (scrollbar-gutter), or on older browsers pad the body by its width.
  // (index.css forces body padding to 0 !important, hence "important" below.)
  useLayoutEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const sbw = window.innerWidth - html.clientWidth;
    const prev = {
      overflow: html.style.overflow,
      gutter: html.style.getPropertyValue("scrollbar-gutter"),
      pad: body.style.getPropertyValue("padding-right"),
      padPrio: body.style.getPropertyPriority("padding-right"),
    };
    const gutter = typeof CSS !== "undefined" && CSS.supports?.("scrollbar-gutter", "stable");
    if (sbw > 0 && gutter) html.style.setProperty("scrollbar-gutter", "stable");
    else if (sbw > 0) body.style.setProperty("padding-right", `${sbw}px`, "important");
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev.overflow;
      html.style.setProperty("scrollbar-gutter", prev.gutter);
      body.style.setProperty("padding-right", prev.pad, prev.padPrio);
    };
  }, []);

  // Focus into the dialog on open.
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, []);

  // Keyboard: Esc, ← →, + − 0, and Tab stays inside the dialog.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onRequestClose();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        go(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(-1);
      } else if (e.key === "+" || e.key === "=") {
        zoomBy(1.5);
      } else if (e.key === "-" || e.key === "_") {
        zoomBy(1 / 1.5);
      } else if (e.key === "0") {
        resetZoom(true);
      } else if (e.key === "Tab") {
        const root = rootRef.current;
        if (!root) return;
        const f = Array.from(root.querySelectorAll<HTMLElement>("button:not([disabled])")).filter(
          (el) => el.offsetParent !== null && getComputedStyle(el).visibility !== "hidden",
        );
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !root.contains(document.activeElement))) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [go, onRequestClose]);

  // Mouse wheel / trackpad pinch zooms (non-passive, so the page never scrolls).
  // iOS Safari's own page-zoom gesture is blocked while the viewer is open.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      const f = Math.exp(-e.deltaY * unit * (e.ctrlKey ? 0.01 : 0.0015));
      zoomAt(zoom.current.s * f, e.clientX, e.clientY, false);
    };
    const stop = (e: Event) => e.preventDefault();
    root.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("gesturestart", stop);
    root.addEventListener("touchmove", stop, { passive: false });
    return () => {
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("gesturestart", stop);
      root.removeEventListener("touchmove", stop);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Pointer gestures (touch, pen and mouse) ──
  const g = useRef({
    pointers: new Map<number, { x: number; y: number }>(),
    mode: "idle" as Mode,
    startX: 0,
    startY: 0,
    startTime: 0,
    base: { s: 1, x: 0, y: 0 } as Zoom,
    pinchDist: 1,
    pinchC: { x: 0, y: 0 },
    lastX: 0,
    lastY: 0,
    lastT: 0,
    vx: 0,
    vy: 0,
    target: null as Element | null,
    lastTap: null as { t: number; x: number; y: number } | null,
  });

  const isControl = (t: EventTarget | null) => t instanceof Element && !!t.closest("button, a");

  const startSingle = (x: number, y: number, mode: Mode) => {
    const s = g.current;
    s.mode = mode;
    s.startX = s.lastX = x;
    s.startY = s.lastY = y;
    s.startTime = s.lastT = performance.now();
    s.vx = s.vy = 0;
    s.base = { ...zoom.current };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (isControl(e.target)) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const s = g.current;
    try {
      rootRef.current?.setPointerCapture?.(e.pointerId);
    } catch {
      /* some browsers refuse capture for a pointer they don't track; gestures still work */
    }
    s.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (s.pointers.size === 1) {
      startSingle(e.clientX, e.clientY, "pending");
      s.target = e.target as Element;
    } else if (s.pointers.size === 2) {
      if (s.mode === "swipe" || s.mode === "dismiss") setTrack(0, 0, true);
      const [a, b] = Array.from(s.pointers.values());
      s.mode = "pinch";
      s.pinchDist = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      const p = panelPoint((a.x + b.x) / 2, (a.y + b.y) / 2);
      const z = zoom.current;
      s.base = { ...z };
      s.pinchC = { x: (p.x - z.x) / z.s, y: (p.y - z.y) / z.s };
      s.lastTap = null;
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const s = g.current;
    if (!s.pointers.has(e.pointerId)) return;
    s.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (s.mode === "pinch") {
      if (s.pointers.size < 2) return;
      const [a, b] = Array.from(s.pointers.values());
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const sc = Math.min(MAX_ZOOM, Math.max(1, (s.base.s * dist) / s.pinchDist));
      const p = panelPoint((a.x + b.x) / 2, (a.y + b.y) / 2);
      applyZoom(clampZoom({ s: sc, x: p.x - sc * s.pinchC.x, y: p.y - sc * s.pinchC.y }), false);
      return;
    }
    if (s.pointers.size !== 1) return;

    const now = performance.now();
    const dt = Math.max(1, now - s.lastT);
    s.vx = 0.7 * ((e.clientX - s.lastX) / dt) + 0.3 * s.vx;
    s.vy = 0.7 * ((e.clientY - s.lastY) / dt) + 0.3 * s.vy;
    s.lastX = e.clientX;
    s.lastY = e.clientY;
    s.lastT = now;
    const dx = e.clientX - s.startX;
    const dy = e.clientY - s.startY;

    if (s.mode === "pending") {
      if (Math.hypot(dx, dy) < 8) return;
      if (zoom.current.s > 1.01) s.mode = "pan";
      else if (Math.abs(dx) > Math.abs(dy)) s.mode = "swipe";
      else s.mode = dy > 0 ? "dismiss" : "ignore";
      s.base = { ...zoom.current };
    }
    if (s.mode === "pan") {
      applyZoom(clampZoom({ s: s.base.s, x: s.base.x + dx, y: s.base.y + dy }), false);
    } else if (s.mode === "swipe") {
      setTrack(n > 1 ? dx : dx * 0.3, 0, false);
    } else if (s.mode === "dismiss") {
      setTrack(0, Math.max(0, dy), false);
    }
  };

  const handleTap = (x: number, y: number) => {
    const s = g.current;
    const onPhoto = !!s.target?.closest("[data-ba-photo]");
    if (!onPhoto) {
      onRequestClose();
      return;
    }
    const now = performance.now();
    const last = s.lastTap;
    if (last && now - last.t < 320 && Math.hypot(x - last.x, y - last.y) < 40) {
      s.lastTap = null;
      if (zoom.current.s > 1.01) resetZoom(true);
      else zoomAt(DOUBLE_TAP_ZOOM, x, y, true);
    } else {
      s.lastTap = { t: now, x, y };
    }
  };

  const endPointer = (e: React.PointerEvent, cancelled: boolean) => {
    const s = g.current;
    if (!s.pointers.has(e.pointerId)) return;
    s.pointers.delete(e.pointerId);

    if (s.mode === "pinch") {
      if (s.pointers.size === 1) {
        const [p] = Array.from(s.pointers.values());
        startSingle(p.x, p.y, zoom.current.s > 1.01 ? "pan" : "ignore");
      } else if (s.pointers.size === 0) {
        if (zoom.current.s < 1.05) resetZoom(true);
        s.mode = "idle";
      }
      return;
    }
    if (s.pointers.size > 0) return;

    const dx = e.clientX - s.startX;
    const dy = e.clientY - s.startY;
    const mode = s.mode;
    s.mode = "idle";
    if (cancelled) {
      setTrack(0, 0, true);
      return;
    }
    if (mode === "pending") {
      if (performance.now() - s.startTime < 500) handleTap(e.clientX, e.clientY);
    } else if (mode === "swipe") {
      const w = stageRef.current?.clientWidth || window.innerWidth;
      const th = Math.min(80, w * 0.18);
      if (n > 1 && (dx < -th || (s.vx < -0.5 && dx < -30))) go(1);
      else if (n > 1 && (dx > th || (s.vx > 0.5 && dx > 30))) go(-1);
      else setTrack(0, 0, true);
    } else if (mode === "dismiss") {
      if (dy > 110 || (s.vy > 0.6 && dy > 40)) onRequestClose();
      else setTrack(0, 0, true);
    }
  };

  const lost = kgLost(item);
  const photos = [
    { key: "before", small: item.beforeImage, large: item.beforeImageLarge, label: `Before · ${item.beforeWeight} kg`, chip: "bg-black/60" },
    { key: "after", small: item.afterImage, large: item.afterImageLarge, label: `After · ${item.afterWeight} kg`, chip: "bg-emerald-600" },
  ];

  const hint = zoomed
    ? coarse
      ? "Drag to look around · double-tap to zoom out"
      : "Drag to look around · double-click to zoom out"
    : coarse
      ? "Pinch or double-tap to zoom · swipe for next"
      : "Scroll or double-click to zoom · ← → for next";

  return createPortal(
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ba-viewer-title"
      className="ba-viewer fixed inset-0 z-[100] flex h-[100dvh] select-none flex-col overflow-hidden text-white"
      style={{ touchAction: "none", overscrollBehavior: "contain" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => endPointer(e, false)}
      onPointerCancel={(e) => endPointer(e, true)}
    >
      <style>{`
        .ba-viewer-backdrop { background: rgba(0,0,0,0.9); }
        @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
          .ba-viewer-backdrop { background: rgba(0,0,0,0.7); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); }
        }
        @keyframes ba-fade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes ba-in-next { from { transform: translateX(22%); opacity: 0.2; } to { transform: none; opacity: 1; } }
        @keyframes ba-in-prev { from { transform: translateX(-22%); opacity: 0.2; } to { transform: none; opacity: 1; } }
        .ba-viewer { animation: ba-fade 160ms ease-out; }
        .ba-in-next { animation: ba-in-next 220ms ease-out; }
        .ba-in-prev { animation: ba-in-prev 220ms ease-out; }
        @media (prefers-reduced-motion: reduce) {
          .ba-viewer, .ba-in-next, .ba-in-prev { animation: none; }
        }
      `}</style>
      <div ref={backdropRef} className="ba-viewer-backdrop absolute inset-0" aria-hidden="true" />

      {/* Top: counter, zoom, close */}
      <div className="relative flex items-center justify-between gap-2 px-3 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] md:px-5">
        <span className="rounded-full bg-white/15 px-3 py-1 text-sm font-bold tabular-nums" aria-hidden="true">
          {index + 1} / {n}
        </span>
        <div className="flex items-center gap-2">
          <IconButton label="Zoom out" onClick={() => zoomBy(1 / 1.6)} disabled={!zoomed}>
            <ZoomOut className="h-5 w-5" />
          </IconButton>
          <IconButton label="Zoom in" onClick={() => zoomBy(1.6)} disabled={atMax}>
            <ZoomIn className="h-5 w-5" />
          </IconButton>
          <IconButton ref={closeRef} label="Close" onClick={onRequestClose}>
            <X className="h-6 w-6" />
          </IconButton>
        </div>
      </div>

      {/* Photos */}
      <div className="relative mx-auto w-full max-w-6xl min-h-0 flex-1 px-3 md:px-20">
        <div ref={stageRef} className="h-full w-full">
          <div ref={trackRef} className="h-full w-full">
            <div
              key={index}
              className={`flex h-full w-full items-center justify-center ${enter === "next" ? "ba-in-next" : enter === "prev" ? "ba-in-prev" : ""}`}
            >
              {geom && (
                <div
                  className={`grid w-full ${geom.stacked ? "grid-cols-1" : "grid-cols-2"}`}
                  style={{ gap: geom.gap }}
                >
                  {photos.map((p, k) => (
                    <div key={p.key} className="flex flex-col items-center">
                      <div
                        ref={panelRefs[k]}
                        className="relative w-full overflow-hidden rounded-xl"
                        style={{ height: geom.H }}
                      >
                        <div
                          ref={layerRefs[k]}
                          data-ba-photo
                          className="absolute inset-0"
                          style={{ transformOrigin: "50% 50%", willChange: "transform" }}
                        >
                          <Photo small={p.small} large={p.large} alt={`${item.name} ${p.key}`} onRatio={addRatio} />
                        </div>
                      </div>
                      <span className={`mt-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold text-white lg:px-3 lg:py-1 lg:text-[15px] ${p.chip}`}>
                        {p.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        {/* Desktop arrows */}
        <IconButton
          label="Previous member"
          onClick={() => go(-1)}
          disabled={n < 2}
          className="absolute left-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 md:flex"
        >
          <ChevronLeft className="h-7 w-7" />
        </IconButton>
        <IconButton
          label="Next member"
          onClick={() => go(1)}
          disabled={n < 2}
          className="absolute right-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 md:flex"
        >
          <ChevronRight className="h-7 w-7" />
        </IconButton>
      </div>

      {/* Bottom: name, kg pill, phone arrows, hint. Desktop (lg): same row, scaled up (Design review 15 Dec). */}
      <div className="relative px-3 pb-[max(0.9rem,env(safe-area-inset-bottom))] pt-2">
        <div className="mx-auto flex max-w-md items-center justify-between gap-3 lg:max-w-xl">
          <IconButton label="Previous member" onClick={() => go(-1)} disabled={n < 2} className="md:invisible">
            <ChevronLeft className="h-6 w-6" />
          </IconButton>
          {/* Between the arrows, never under them. A long name wraps: name first, kg chip below. Never cut off. */}
          <div
            className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center"
            aria-live="polite"
          >
            <h2
              id="ba-viewer-title"
              className="min-w-0 max-w-full break-words text-base font-extrabold leading-tight md:text-lg lg:text-[20px]"
            >
              {item.name}
            </h2>
            <span className="sr-only">
              , photo {index + 1} of {n}
            </span>
            {lost && (
              <span className="flex-shrink-0 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-extrabold text-emerald-700 lg:px-3 lg:py-1 lg:text-base">
                −{lost} kg
              </span>
            )}
          </div>
          <IconButton label="Next member" onClick={() => go(1)} disabled={n < 2} className="md:invisible">
            <ChevronRight className="h-6 w-6" />
          </IconButton>
        </div>
        <p className="mt-1.5 text-center text-[11px] text-white/75 lg:mt-2 lg:text-sm lg:text-[#D4D4D8]">{hint}</p>
      </div>
    </div>,
    document.body,
  );
};
