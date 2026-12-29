import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useMeta } from "@/hooks/useMeta";
import { ChatButton } from "@/components/masterclass/ChatButton";
import { TransformationsSection } from "@/components/challenge";
import {
  SIX_MONTH_FLASH_ID,
  sixMonthCloseLabel,
  isSixMonthOfferLive as isPersonalOfferLive,
} from "@/config/sixMonthOffer";
import type { CommunityTier } from "@/config/communityOffer";
import {
  CommunityPlanCards,
  CommunityBottomButtons,
  CommunityStickyBar,
} from "@/components/community/CommunityPlanCards";
import { useFlashOffer, formatMmSs } from "@/hooks/useFlashOffer";

/**
 * /6-month-offer — the offer Sumit pitches to 21 Day Challenge Group Plan members in the Week 2 live
 * session. B158 (Sun 13 Dec 2026) is matched to the Master Class offer (owner, 12 Dec 2026): the same
 * 2 plans (Sumit's Community 3 / 6 months), prices and Razorpay pages as /join (communityOffer.ts).
 * Sumit's 15-minute flash price when he presses the button (row SIX_MONTH_FLASH_ID), the offer price
 * (+1 month extra) inside the window (sixMonthOffer.ts), the regular price otherwise.
 */

const SOURCE = "B158 Community Offer";

function useLiveNow(): boolean {
  const [live, setLive] = useState(() => isPersonalOfferLive());
  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => setLive(isPersonalOfferLive()), 15_000);
    return () => clearInterval(id);
  }, [live]);
  return live;
}

const FAQS = [
  {
    q: "What is the difference between the two plans?",
    a: "Both plans give you the same Sumit's Community: live group yoga classes with recordings, the group weekly diet plan, Sumit's voice notes, the weekly community meet, and Mini, your AI Coach. The 6-month plan gives you more time, and a 1-on-1 call with Sumit — Mini books it with you on your first call.",
  },
  {
    q: "What happens to my 21 Day Challenge?",
    a: "Nothing changes — finish your 21 days with the batch as planned. Your new plan switches on by itself after you pay, and you set its start day with Mini, your AI coach, on a short call (tomorrow or any day).",
  },
  {
    q: "What is the 1 month extra?",
    a: "If you join at today's price, you get 1 month extra: 4 months on the 3-month plan, 7 months on the 6-month plan. The regular price has no extra month.",
  },
  {
    q: "How do I get started after paying?",
    a: "You see a confirmation straight away, with your Grocery List for Weight Loss to download. Your plan switches on by itself in the Svastha app in a few minutes. Then you set your start day with Mini, your AI coach, on a short call. If anything looks wrong, message us and we will fix it.",
  },
] as const;

const SixMonthOffer = () => {
  const live = useLiveNow();
  const flash = useFlashOffer(live, SIX_MONTH_FLASH_ID);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useMeta({
    title: "Make it permanent — Sumit's Community | Svastha",
    description:
      "Continue after your 21 days with Sumit's Community for 3 or 6 months — plus 1 month extra at today's price.",
    ogTitle: "Make it permanent — Sumit's Community",
    ogDescription: "Sumit's Community, 3 or 6 months + 1 month extra.",
    ogImage: "https://campaign.svastha.fit/masterclass-og.jpg",
    twitterImage: "https://campaign.svastha.fit/masterclass-og.jpg",
  });

  const tier: CommunityTier = flash.active ? "flash" : live ? "mc" : "regular";

  return (
    <div className="min-h-screen overflow-x-hidden bg-white pb-28">
      <div className="bg-gray-950 px-4 py-3 text-center">
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-gray-400">
          Ultimate 21 Day Weight Loss Challenge · Week 2
        </p>
        <p className="mt-0.5 text-sm font-bold text-white md:text-base">
          Sumit&apos;s Community — for challenge members
        </p>
      </div>

      <section className="px-5 pb-10 pt-10 md:pb-14 md:pt-16">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-3xl text-center"
        >
          {live ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
              </span>
              {flash.active
                ? "Live flash price — ends in " + formatMmSs(flash.secondsLeft)
                : "Challenge members\u2019 price — closes " + sixMonthCloseLabel()}
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700 ring-1 ring-emerald-200">
              Sumit&apos;s Community
            </span>
          )}

          <h1 className="mt-5 text-[30px] font-extrabold leading-[1.12] tracking-tight text-gray-950 sm:text-4xl md:text-5xl">
            21 days started it.
            <br />
            <span className="text-emerald-600">Now make it permanent.</span>
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-gray-600 md:text-lg">
            Keep going with Sumit, the classes and the group for 3 or 6 months.
            {live && (
              <>
                {" "}Join today and get <strong>1 month extra</strong>.
              </>
            )}
          </p>
        </motion.div>

        <div className="mx-auto mt-7 max-w-2xl">
          {flash.active ? (
            <div className="rounded-2xl bg-amber-400 px-5 py-5 text-center shadow-lg shadow-amber-400/30">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-amber-900">
                ⚡ Live flash offer
              </p>
              <p className="mt-2 text-xl font-extrabold leading-snug text-gray-950 md:text-2xl">
                Ends in <span className="tabular-nums">{formatMmSs(flash.secondsLeft)}</span>
              </p>
              <p className="mt-2 text-base font-extrabold leading-snug text-gray-950">
                🎁 Join now: the lowest price + 1 month extra.
              </p>
              <p className="mt-2 text-sm leading-relaxed text-amber-950">
                Only for the people in the live session right now. When the timer
                hits zero, the price goes back up.
              </p>
            </div>
          ) : live ? (
            <div className="rounded-2xl bg-red-600 px-5 py-5 text-center shadow-lg shadow-red-600/20">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-red-100">
                Offer ends soon
              </p>
              <p className="mt-2 text-xl font-extrabold leading-snug text-white md:text-2xl">
                Today&apos;s price + 1 month extra, only for challenge members.
              </p>
              <p className="mt-2 text-sm leading-relaxed text-red-100">
                At 12 midnight {sixMonthCloseLabel()} this page goes back to the usual price. You
                won&apos;t get a reminder.
              </p>
            </div>
          ) : null}
        </div>
      </section>

      <CommunityPlanCards tier={tier} offerNote={"Today\u2019s price"} source={SOURCE} />

      <TransformationsSection clean heading="Real results from our members" subHeading="Before and after, in their own words." />

      <section className="px-5 py-14 md:py-20">
        <div className="mx-auto max-w-2xl">
          <h2 className="text-center text-2xl font-extrabold tracking-tight text-gray-950 md:text-3xl">
            Before you decide
          </h2>
          <Accordion type="single" collapsible className="mt-6 space-y-3">
            {FAQS.map((f, i) => (
              <AccordionItem
                key={f.q}
                value={`faq-${i}`}
                className="overflow-hidden rounded-2xl border-2 border-gray-100 bg-white px-4 data-[state=open]:border-emerald-200 data-[state=open]:bg-emerald-50/40"
              >
                <AccordionTrigger className="py-4 text-left text-[15px] font-bold text-gray-950 hover:no-underline md:text-base">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="pb-4 text-sm leading-relaxed text-gray-600">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <section className="bg-gray-950 px-5 py-16 text-center md:py-20">
        <div className="mx-auto max-w-2xl">
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-white md:text-4xl">
            You will be glad you didn&apos;t stop.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-base text-gray-400">
            Most people regain the weight when the guidance stops. Don&apos;t stop.
          </p>
          <CommunityBottomButtons tier={tier} source={SOURCE} />
          <p className="mt-6 text-xs text-gray-500">Payments are handled by Razorpay.</p>
        </div>
      </section>

      <CommunityStickyBar tier={tier} source={SOURCE} />
      <ChatButton />
    </div>
  );
};

export default SixMonthOffer;
