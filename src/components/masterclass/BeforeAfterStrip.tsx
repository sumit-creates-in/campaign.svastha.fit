import { memberPhotoTransformations, type Transformation } from "@/components/challenge/TransformationsSection";

/**
 * Before/after photos at the very top of /masterclass (Sumit, 9 Dec 2026:
 * "place them on the top so the viewer sees them as soon as they land").
 * Only members who allowed social-media sharing in the app
 * (`memberPhotoTransformations`); names, photos and kg only — no quotes, so
 * no time frames or health claims can slip in. Slides by itself (CSS only),
 * pauses while touched or hovered.
 */

const kgLost = (t: Transformation) =>
  t.beforeWeight && t.afterWeight ? +(t.beforeWeight - t.afterWeight).toFixed(1) : null;

const Card = ({ t, eager }: { t: Transformation; eager: boolean }) => (
  <div className="w-[210px] flex-shrink-0 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-md md:w-[240px]">
    <div className="grid h-40 grid-cols-2 md:h-48">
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
  const list = memberPhotoTransformations;
  if (!list.length) return null;

  return (
    <section className="bg-gradient-to-b from-emerald-50 to-white pb-4 pt-4 md:pt-6" aria-label="Member before and after photos">
      <style>{`
        @keyframes ba-strip-slide { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .ba-strip-track { animation: ba-strip-slide ${list.length * 7}s linear infinite; }
        .ba-strip:hover .ba-strip-track, .ba-strip:active .ba-strip-track { animation-play-state: paused; }
        @media (prefers-reduced-motion: reduce) { .ba-strip-track { animation: none; } }
      `}</style>
      <p className="mb-3 px-4 text-center text-sm font-extrabold uppercase tracking-wider text-emerald-700 md:text-base">
        Real members · Real results 👇
      </p>
      <div className="ba-strip overflow-hidden">
        <div className="ba-strip-track flex w-max gap-3 px-3 md:gap-4">
          {[...list, ...list].map((t, i) => (
            <Card key={`${t.name}-${i}`} t={t} eager={i < 3} />
          ))}
        </div>
      </div>
    </section>
  );
};
