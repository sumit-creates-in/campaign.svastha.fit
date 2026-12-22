import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Sparkles, Flame, Timer, Utensils, Leaf, CalendarDays, type LucideIcon } from "lucide-react";
import { MASTERCLASS, PRICING } from "@/config/masterclass";
import { StandoutVideo } from "./StandoutVideo";
import { BeforeAfterStrip } from "./BeforeAfterStrip";

// 9 Dec 2026 (Sumit): Kirti's review leads the page; the intro moved to
// IntroVideoSection, right under the hero.
const KIRTI_VIDEO = "/videos/kirti-13kg.mp4";
/** No before/after picture: the member and the coach only (Meta review). */
const KIRTI_COVER = "/videos/kirti-story-cover.jpg";

interface Props {
  onRegister: () => void;
}

/**
 * 15 Dec 2026 (Sumit, 14 Dec): show what they will learn, not the logistics.
 * Replaces the 4 chips (pick your date / 90 min / Zoom / Hindi + English),
 * which now sit in one small line under this list. Wording rules: no cure or
 * medical claims, no kilos promised, no time frame, never "free".
 */
const LEARN: { icon: LucideIcon; title: string; body: string; tint: string }[] = [
  {
    icon: Sparkles,
    title: "The 5 Golden Rules",
    body: "The habits behind the member stories on this page",
    tint: "from-amber-500 to-orange-500",
  },
  {
    icon: Flame,
    title: "Burn fat for energy",
    body: "How meal timing helps your body use stored fat",
    tint: "from-rose-500 to-red-500",
  },
  {
    icon: Timer,
    title: "The right way of fasting",
    body: "Built around Indian meal times and family routines",
    tint: "from-emerald-500 to-teal-500",
  },
  {
    icon: Utensils,
    title: "The right way of eating",
    body: "Dal, chawal, roti, sabzi: what, how much and when",
    tint: "from-sky-500 to-blue-500",
  },
  {
    icon: Leaf,
    title: "The best detox",
    body: "From your own kitchen. No pills, no powders",
    tint: "from-lime-500 to-green-600",
  },
];

/** The yellow line under the event name (Sumit, 14 Dec: "a bold claim"). */
const RESULT_LINE = { big: "Kirti lost 13 kg", small: "with home food" };

/** Headline + member photos: after "you'll learn" (Sumit, 22 Dec 2026). */
const MemberPhotos = () => (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
      className="mx-auto mt-10 max-w-3xl text-center"
    >
      <h2 className="text-[28px] leading-[1.15] font-extrabold text-gray-900 sm:text-4xl md:text-5xl">
        Weight Loss With the Food You Already Cook.{" "}
        <span className="text-emerald-600">
          Here&apos;s the Plan.
        </span>
      </h2>
      {/* 9 Dec 2026 (Sumit): before/after photos replace the "In 90 minutes…"
          line. (Removed 8 Dec for Meta's landing-page review; Sumit's call
          to bring them back.) */}
      <BeforeAfterStrip />
    </motion.div>
);

export const MasterClassHero = ({ onRegister }: Props) => {

  return (
    <section className="bg-white px-4 pb-16 pt-6 md:pb-24 md:pt-10">
      <div className="container mx-auto max-w-6xl">
        {/* Eyebrow */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
            </span>
            {MASTERCLASS.platformLabel} · {MASTERCLASS.kind}
          </span>
        </motion.div>

        {/* Event name — the thing they are actually registering for */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="mx-auto mt-5 max-w-3xl overflow-hidden rounded-2xl border-2 border-emerald-500 bg-gradient-to-r from-emerald-600 to-green-600 px-3 pb-9 pt-4 text-center shadow-lg md:pb-10"
        >
          {/* 22 Dec 2026 (Sumit): name + two lines; "New Year" is a tag. */}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-extrabold uppercase tracking-[0.15em] text-emerald-700 shadow md:text-sm">
            🎉 {MASTERCLASS.tag}
          </span>
          {/* Biggest text on the page (Sumit, 22 Dec 2026): keep every other size below this. */}
          <h1 className="mt-3 text-balance text-[min(50px,13.3vw)] font-extrabold leading-[1.05] tracking-tight text-white md:text-[64px]">
            {MASTERCLASS.name}
          </h1>
          <p className="mt-3 text-balance text-base font-bold text-white md:text-xl">{MASTERCLASS.nameLine}</p>
          <p className="mt-1 text-balance text-[13px] font-medium text-emerald-50 md:text-base">{MASTERCLASS.promise}</p>
        </motion.div>

        {/* Pinned to the bottom edge of the event box. No kg or time frame here
            (8 Dec 2026): Meta also reviews the page the ad opens. 9 Dec 2026
            (Sumit): "Home Food + Yoga" made people think yoga is a must, so
            the line is about the food only. */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="relative z-10 -mt-5 px-2 text-center"
        >
          {/* 15 Dec 2026 (Sumit, 14 Dec): "Eat Dal Chawal, Roti Sabzi & Lose
              Weight" was not convincing; a bold line in the 21-day style.
              A real member's result, as already shown on this page (kg OK, no
              time frame, not a promise). */}
          <span className="inline-block rounded-3xl bg-yellow-300 px-6 py-2.5 text-2xl font-extrabold uppercase leading-tight tracking-wide text-gray-900 shadow-xl ring-4 ring-white md:px-10 md:py-3 md:text-4xl">
            <span className="whitespace-nowrap">{RESULT_LINE.big}</span>
            <span className="mt-0.5 block text-lg text-emerald-700 md:text-2xl">{RESULT_LINE.small}</span>
          </span>
          <p className="mt-2 text-[11px] text-gray-500">
            Real member. Results differ from person to person.
          </p>
        </motion.div>

        {/* Video + what they will learn */}
        <div className="mx-auto mt-8 grid max-w-3xl items-start gap-8 lg:grid-cols-2 lg:gap-8">
          {/* Video first on mobile — it does the selling */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="order-first w-full lg:order-last"
          >
            {/* 9 Dec 2026 (Sumit): Kirti's review leads; the intro is the next section. */}
            <StandoutVideo
              src={KIRTI_VIDEO}
              poster={KIRTI_COVER}
              posterFit="contain"
              tag="Member review · 1:17 🔊"
              caption="Hear Kirti's story in her own words"
              captionSub="Real member · home food"
              title="Kirti lost 13 kg – member review"
              trackPrefix="KirtiVideo"
              page="masterclass-hero"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            {/* What you'll learn (replaces the 4 logistics chips, 15 Dec 2026) */}
            <div className="rounded-2xl border-2 border-emerald-100 bg-emerald-50/50 p-4 md:p-5">
              <p className="text-center text-sm font-extrabold uppercase tracking-wider text-emerald-700 lg:text-left">
                In this workshop you&apos;ll learn
              </p>
              <ul className="mt-3 space-y-2.5">
                {LEARN.map(({ icon: Icon, title, body, tint }) => (
                  <li key={title} className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${tint} shadow-sm`}
                    >
                      <Icon className="h-[18px] w-[18px] text-white" strokeWidth={2.4} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[15px] font-bold leading-snug text-gray-900">
                        {title}
                      </span>
                      <span className="block text-[13px] leading-snug text-gray-600">{body}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-center text-xs text-gray-600">
                + Live Q&amp;A: ask Sumit about your own routine
              </p>
            </div>
          </motion.div>
        </div>

        <MemberPhotos />

        {/* Details, price and button */}
        <div className="mx-auto mt-6 max-w-md">
          {/* Date, length, platform and language: one small line. No date
              in the page text; it is picked inside Register (10 Dec 2026). */}
          <p className="mt-3 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-xs font-medium text-gray-600">
            <CalendarDays className="h-3.5 w-3.5 text-emerald-600" />
            <span>Pick your date when you register</span>
            <span aria-hidden="true">·</span>
            <span>{MASTERCLASS.durationLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{MASTERCLASS.platformLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{MASTERCLASS.languageLabel}</span>
          </p>

          {/* Price */}
          <div className="mt-6 flex items-baseline justify-center gap-3">
            <span className="text-4xl font-extrabold text-gray-900">
              {PRICING.price}
            </span>
            <span className="text-sm font-medium text-gray-500">only</span>
          </div>
          <p className="mt-1.5 text-center text-xs text-gray-500">
            A token fee keeps the room serious. Only people who genuinely want
            to change turn up — and that is who you want to be sitting with.
          </p>

          {/* CTA */}
          <Button
            id="mc-hero-cta"
            onClick={onRegister}
            size="lg"
            className="no-heartbeat mt-5 w-full rounded-full bg-gradient-to-r from-green-600 to-lime-500 py-7 text-lg font-bold text-white shadow-xl transition-all hover:scale-[1.02] hover:from-green-700 hover:to-lime-600"
          >
            Reserve My Seat — {PRICING.price}
          </Button>
        </div>
      </div>
    </section>
  );
};
