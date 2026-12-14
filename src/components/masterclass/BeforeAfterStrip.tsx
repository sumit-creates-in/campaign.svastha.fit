import { useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { memberPhotoTransformations, type Transformation } from "@/components/challenge/TransformationsSection";

/**
 * Before/after photos right under the hero headline (Sumit, 9 Dec 2026). They
 * replace the "In 90 minutes…" line. No auto-scroll: the visitor swipes, with a
 * hint that hides after the first swipe.
 * Only members who allowed social-media sharing in the app
 * (`memberPhotoTransformations`); names, photos and kg only — no quotes, so no
 * time frames or health claims can slip in.
 */

/**
 * Kirti first (Sumit, 14 Dec 2026): she is the member in the review video and
 * the yellow line ("Kirti lost 13 kg"). Her own app before & after, which she
 * shared with social-media sharing and weight switched on (approved 5 Dec);
 * 80.7 → 67.6 kg. Masterclass page only, so the 21-day pages don't change.
 */
const KIRTI: Transformation = {
  beforeImage: "/transformations/kirti-before.webp",
  afterImage: "/transformations/kirti-after.webp",
  name: "Kirti",
  beforeWeight: 80.7,
  afterWeight: 67.6,
  text: "",
};

const kgLost = (t: Transformation) =>
  t.beforeWeight && t.afterWeight ? +(t.beforeWeight - t.afterWeight).toFixed(1) : null;

const Card = ({ t, eager }: { t: Transformation; eager: boolean }) => (
  <div className="w-[230px] flex-shrink-0 snap-start overflow-hidden rounded-2xl border border-gray-100 bg-white text-left shadow-md md:w-[250px]">
    <div className="grid h-44 grid-cols-2 md:h-48">
      <div className="relative overflow-hidden">
        <img
          src={t.beforeImage}
          alt={`${t.name} before`}
          className="h-full w-full object-cover object-top"
          loading={eager ? "eager" : "lazy"}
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
        />
        <span className="absolute inset-x-0 bottom-0 bg-emerald-600/85 py-0.5 text-center text-[10px] font-bold text-white">
          After · {t.afterWeight} kg
        </span>
      </div>
    </div>
    <div className="flex items-center justify-between gap-1 px-2.5 py-2">
      <span className="truncate text-xs font-bold text-gray-900">{t.name}</span>
      {kgLost(t) && (
        <span className="flex-shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-extrabold text-emerald-700">
          −{kgLost(t)} kg
        </span>
      )}
    </div>
  </div>
);

export const BeforeAfterStrip = () => {
  const list = [KIRTI, ...memberPhotoTransformations];
  const scrollRef = useRef<HTMLDivElement>(null);
  const [swiped, setSwiped] = useState(false);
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
          <Card key={t.name} t={t} eager={i < 3} />
        ))}
      </div>
      <p className="mt-1 text-center text-[11px] text-gray-500">
        {list.length} members · swipe left to see all →
      </p>
    </div>
  );
};
