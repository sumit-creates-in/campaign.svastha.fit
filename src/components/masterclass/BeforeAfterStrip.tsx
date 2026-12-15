import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronRight, Expand } from "lucide-react";
import { memberPhotoTransformations, type Transformation } from "@/components/challenge/TransformationsSection";
import { BeforeAfterViewer, type ViewerItem } from "./BeforeAfterViewer";

/**
 * Before/after photos right under the hero headline (Sumit, 9 Dec 2026). They
 * replace the "In 90 minutes…" line. No auto-scroll: the visitor swipes, with a
 * hint that hides after the first swipe.
 * Only members who allowed social-media sharing in the app
 * (`memberPhotoTransformations`); names, photos and kg only — no quotes, so no
 * time frames or health claims can slip in.
 *
 * 15 Dec 2026 (Sumit): a tap on a card opens it full screen (BeforeAfterViewer):
 * bigger photos, zoom, swipe through, blurred page behind. The phone's Back
 * button closes it.
 */

/** A strip card; `…Large` = sharper file for the full-screen viewer only. */
type StripItem = Transformation & { beforeImageLarge?: string; afterImageLarge?: string };

/**
 * Kirti first (Sumit, 14 Dec 2026): she is the member in the review video and
 * the yellow line ("Kirti lost 13 kg"). Her own app before & after, which she
 * shared with social-media sharing and weight switched on (approved 5 Dec);
 * 80.7 → 67.6 kg. Masterclass page only, so the 21-day pages don't change.
 * The strip uses 480×640 copies; the viewer loads her app originals (960×1280).
 */
const KIRTI: StripItem = {
  beforeImage: "/transformations/kirti-before.webp",
  afterImage: "/transformations/kirti-after.webp",
  beforeImageLarge: "/transformations/kirti-before-large.webp",
  afterImageLarge: "/transformations/kirti-after-large.webp",
  name: "Kirti",
  beforeWeight: 80.7,
  afterWeight: 67.6,
  text: "",
};

const LIST: StripItem[] = [KIRTI, ...memberPhotoTransformations];

/** The other members' strip photos are already their full app uploads, so the viewer reuses them. */
const VIEWER_ITEMS: ViewerItem[] = LIST.map((t) => ({
  name: t.name || "",
  beforeImage: t.beforeImage || "",
  afterImage: t.afterImage || "",
  beforeImageLarge: t.beforeImageLarge,
  afterImageLarge: t.afterImageLarge,
  beforeWeight: t.beforeWeight,
  afterWeight: t.afterWeight,
}));

const HISTORY_KEY = "baViewer";

const kgLost = (t: Transformation) =>
  t.beforeWeight && t.afterWeight ? +(t.beforeWeight - t.afterWeight).toFixed(1) : null;

const Card = ({
  t,
  eager,
  onOpen,
  buttonRef,
}: {
  t: Transformation;
  eager: boolean;
  onOpen: () => void;
  buttonRef: (el: HTMLButtonElement | null) => void;
}) => {
  // A sideways drag on the strip scrolls it; only a real tap opens the viewer.
  const down = useRef<{ x: number; y: number; scroll: number } | null>(null);
  const stripScroll = (el: HTMLElement) => el.parentElement?.scrollLeft ?? 0;
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={`Open ${t.name}'s before and after photos`}
      onPointerDown={(e) => {
        down.current = { x: e.clientX, y: e.clientY, scroll: stripScroll(e.currentTarget) };
      }}
      onClick={(e) => {
        const d = down.current;
        down.current = null;
        if (
          d &&
          e.detail > 0 &&
          (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10 ||
            Math.abs(stripScroll(e.currentTarget) - d.scroll) > 5)
        )
          return;
        onOpen();
      }}
      className="no-heartbeat group relative block w-[230px] flex-shrink-0 snap-start overflow-hidden rounded-2xl border border-gray-100 bg-white text-left shadow-md transition-shadow hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 md:w-[250px]"
    >
      <div className="grid h-44 grid-cols-2 md:h-48">
        <div className="relative overflow-hidden">
          <img
            src={t.beforeImage}
            alt={`${t.name} before`}
            className="h-full w-full object-cover object-top"
            loading={eager ? "eager" : "lazy"}
            draggable={false}
          />
          <span className="absolute inset-x-0 bottom-0 bg-black/55 py-0.5 text-center text-[10px] font-bold text-white">
            Before · {t.beforeWeight} kg
          </span>
        </div>
        <div className="relative overflow-hidden">
          <img
            src={t.afterImage}
            alt={`${t.name} after`}
            className="h-full w-full object-cover object-top"
            loading={eager ? "eager" : "lazy"}
            draggable={false}
          />
          <span className="absolute inset-x-0 bottom-0 bg-emerald-600/85 py-0.5 text-center text-[10px] font-bold text-white">
            After · {t.afterWeight} kg
          </span>
        </div>
      </div>
      {/* Shows the card opens bigger. */}
      <span
        aria-hidden="true"
        className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/45 text-white transition-colors group-hover:bg-black/65"
      >
        <Expand className="h-3.5 w-3.5" strokeWidth={2.5} />
      </span>
      <div className="flex items-center justify-between gap-1 px-2.5 py-2">
        <span className="truncate text-xs font-bold text-gray-900">{t.name}</span>
        {kgLost(t) && (
          <span className="flex-shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-extrabold text-emerald-700">
            −{kgLost(t)} kg
          </span>
        )}
      </div>
    </button>
  );
};

export const BeforeAfterStrip = () => {
  const list = LIST;
  const scrollRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [swiped, setSwiped] = useState(false);
  const [viewer, setViewer] = useState<number | null>(null);
  const viewerRef = useRef<number | null>(null);
  viewerRef.current = viewer;

  /** Marks the history entry of this opening (a reload keeps old entries' state). */
  const tokenRef = useRef("");
  const isOurEntry = () => !!tokenRef.current && window.history.state?.[HISTORY_KEY] === tokenRef.current;

  // After a reload while the viewer was open, the page sits on an old viewer entry: clear its mark.
  useEffect(() => {
    const state = window.history.state;
    if (state && typeof state === "object" && HISTORY_KEY in state) {
      const rest = { ...state };
      delete rest[HISTORY_KEY];
      window.history.replaceState(rest, "");
    }
  }, []);

  const open = (i: number) => {
    // One history entry while open, so the phone's Back button closes the viewer.
    const state = window.history.state;
    tokenRef.current = `${Date.now()}-${i}`;
    window.history.pushState(
      { ...(state && typeof state === "object" ? state : {}), [HISTORY_KEY]: tokenRef.current },
      "",
    );
    setViewer(i);
  };

  /** Closed (by Back or by us): hide it and give focus back to the member's card. */
  const finishClose = useCallback(() => {
    const i = viewerRef.current;
    setViewer(null);
    if (i === null) return;
    requestAnimationFrame(() => {
      const card = cardRefs.current[i];
      const strip = scrollRef.current;
      if (!card) return;
      if (strip) {
        const left = card.offsetLeft - strip.offsetLeft;
        if (left < strip.scrollLeft || left + card.offsetWidth > strip.scrollLeft + strip.clientWidth)
          strip.scrollLeft = left - 16;
      }
      card.focus({ preventScroll: true });
    });
  }, []);

  /** X, Esc, tap outside, swipe down: step back over our history entry (popstate then closes). */
  const requestClose = useCallback(() => {
    if (isOurEntry()) window.history.back();
    else finishClose();
     
  }, [finishClose]);

  useEffect(() => {
    if (viewer === null) return;
    const onPop = () => {
      if (!isOurEntry()) finishClose();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
     
  }, [viewer, finishClose]);

  if (!list.length) return null;

  const nudge = () => scrollRef.current?.scrollBy({ left: 240, behavior: "smooth" });

  return (
    <div className="mt-5" aria-label="Member before and after photos">
      <style>{`
        @keyframes ba-hint { 0%,100% { transform: translateX(0); } 50% { transform: translateX(6px); } }
        .ba-hint-arrow { animation: ba-hint 1.2s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .ba-hint-arrow { animation: none; } }
      `}</style>
      <div className="flex items-center justify-between gap-2 px-1">
        <p className="whitespace-nowrap text-[11px] font-extrabold uppercase tracking-normal text-emerald-700 md:text-sm">
          Real members, real results
        </p>
        <button
          type="button"
          onClick={nudge}
          className={`no-heartbeat inline-flex flex-shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow transition-opacity md:text-sm ${swiped ? "opacity-60" : "opacity-100"}`}
          aria-label="See more before and after photos"
        >
          Swipe for more
          <ChevronRight className="ba-hint-arrow h-4 w-4" />
        </button>
      </div>
      <div
        ref={scrollRef}
        onScroll={(e) => {
          if (!swiped && e.currentTarget.scrollLeft > 20) setSwiped(true);
        }}
        className="-mx-4 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {list.map((t, i) => (
          <Card
            key={t.name}
            t={t}
            eager={i < 3}
            onOpen={() => open(i)}
            buttonRef={(el) => {
              cardRefs.current[i] = el;
            }}
          />
        ))}
      </div>
      <p className="mt-1 text-center text-[11px] text-gray-500">
        {list.length} members · tap a photo to see it bigger
      </p>
      {viewer !== null && (
        <BeforeAfterViewer
          items={VIEWER_ITEMS}
          index={viewer}
          onIndexChange={setViewer}
          onRequestClose={requestClose}
        />
      )}
    </div>
  );
};
