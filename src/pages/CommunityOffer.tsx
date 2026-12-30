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
  TWELVE_WEEK_FLASH_ID,
  isTwelveWeekOfferLive,
  twelveWeekScheduledFlashSecondsLeft,
} from "@/config/twelveWeekOffer";
import { COMMUNITY_PLANS, type CommunityTier } from "@/config/communityOffer";
import {
  CommunityPlanCards,
  CommunityBottomButtons,
  CommunityStickyBar,
} from "@/components/community/CommunityPlanCards";
import { useFlashOffer, formatMmSs } from "@/hooks/useFlashOffer";

/**
 * /join — the offer at the end of the Master Class from Sun 13 Dec 2026 (owner, 12 Dec 2026):
 * Sumit's Community, 3 months or 6 months. Same price windows as the 12-week offer it replaces
 * (TWELVE_WEEK_CLASSES in twelveWeekOffer.ts): the 15-minute flash price in the last 15 minutes of
 * each class or when Sumit presses the button (row mc13dec), whichever has more time left; the
 * Workshop price until 12 midnight; the regular price at any other time.
 * Plans, prices and Razorpay pages: src/config/communityOffer.ts.
 */

const SOURCE = "Community Offer";

/** Re-checks the clock every second, so the page switches by itself at the class start, the flash and midnight. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/** Flash = the scheduled last 15 minutes of a class OR Sumit's button, whichever has more time left. */
function useMasterClassFlash(live: boolean, now: number) {
  const button = useFlashOffer(live, TWELVE_WEEK_FLASH_ID);
  const secondsLeft = live ? Math.max(button.secondsLeft, twelveWeekScheduledFlashSecondsLeft(now)) : 0;
  return { active: secondsLeft > 0, secondsLeft };
}

const FAQS = [
  {
    q: "What is the difference between the two plans?",
    a: "Both plans give you the same Sumit's Community: Mini, your personal weight loss AI coach, a personalised diet plan with your home food, live group yoga classes with recordings, Sumit's voice notes and his live session every Sunday. The 6-month plan gives you more time, and a 1-on-1 call with Sumit — Mini books it with you on your first call.",
  },
  {
    q: "When do I start?",
    a: "Tomorrow or any day you like. After you pay, your plan switches on by itself in the Svastha app in a few minutes. You set your start day with Mini, your weight loss AI coach, on a call.",
  },
  {
    q: "What is the 1 month extra?",
    a: "If you join at the flash price or the Workshop price, you get 1 month extra: 4 months on the 3-month plan, 7 months on the 6-month plan. The regular price has no extra month.",
  },
  {
    q: "What is the Grocery List for Weight Loss?",
    a: "Sumit's list of what to keep in your kitchen for the plan. Every buyer gets it: you can download it on the page that opens right after your payment.",
  },
  {
    q: "I am busy some days. Will I miss things?",
    a: "Every class is recorded and shared the same day, and the plan is built on normal home food. One busy day does not break your plan.",
  },
] as const;

/** Only while the prices on the page have GST on top. */
function gstFaq(tier: CommunityTier) {
  const parts = COMMUNITY_PLANS.filter((p) => p.tiers[tier].withGst).map(
    (p) => `${p.months} months: ${p.tiers[tier].price} + GST = ${p.tiers[tier].withGst}`,
  );
  return parts.length ? [{ q: "Is GST included?", a: `No, 5% GST is added. ${parts.join(". ")}.` }] : [];
}

const CommunityOffer = () => {
  const now = useNow();
  const live = isTwelveWeekOfferLive(now);
  const flash = useMasterClassFlash(live, now);
  const tier: CommunityTier = flash.active ? "flash" : live ? "mc" : "regular";

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useMeta({
    title: "Sumit's Community — Live Workshop offer | Svastha",
    description:
      "Sumit's Community for 3 or 6 months: Mini, your weight loss AI coach, a personalised diet plan, live yoga classes and Sumit's voice notes. Start any day.",
    ogTitle: "Sumit's Community — 3 or 6 months",
    ogDescription: "A personalised diet plan, live yoga classes and Sumit's voice notes. Start any day.",
    ogImage: "https://campaign.svastha.fit/masterclass-og.jpg",
    twitterImage: "https://campaign.svastha.fit/masterclass-og.jpg",
  });

  return (
    <div className="min-h-screen overflow-x-hidden bg-white pb-28">
      <div className="bg-gray-950 px-4 py-3 text-center">
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-gray-400">
          Live Workshop · Sumit Sharma
        </p>
        <p className="mt-0.5 text-sm font-bold text-white md:text-base">
          Sumit&apos;s Community — 3 or 6 months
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
                : "Workshop price — closes tonight at 12 midnight"}
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700 ring-1 ring-emerald-200">
              Sumit&apos;s Community
            </span>
          )}

          <h1 className="mt-5 text-[30px] font-extrabold leading-[1.12] tracking-tight text-gray-950 sm:text-4xl md:text-5xl">
            You have the plan.
            <br />
            <span className="text-emerald-600">Now let&apos;s follow it together.</span>
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-gray-600 md:text-lg">
            Join Sumit&apos;s Community for 3 or 6 months: Mini, your weight loss AI coach, a personalised
            diet plan with your home food, live yoga classes and Sumit&apos;s voice notes. Start tomorrow or any day.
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
                The Workshop price + 1 month extra, only for today&apos;s room.
              </p>
              <p className="mt-2 text-sm leading-relaxed text-red-100">
                It closes tonight at 12 midnight. After that this page goes back to the
                usual price, with no extra month. You won&apos;t get a reminder.
              </p>
            </div>
          ) : null}
        </div>
      </section>

      <CommunityPlanCards tier={tier} offerNote="Workshop price" source={SOURCE} />

      <TransformationsSection clean heading="Real results from our members" subHeading="Before and after, in their own words." />

      <section className="px-5 py-14 md:py-20">
        <div className="mx-auto max-w-2xl">
          <h2 className="text-center text-2xl font-extrabold tracking-tight text-gray-950 md:text-3xl">
            Before you decide
          </h2>
          <Accordion type="single" collapsible className="mt-6 space-y-3">
            {[...FAQS, ...gstFaq(tier)].map((f) => (
              <AccordionItem
                key={f.q}
                value={f.q}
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
            You will be glad you started today.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-base text-gray-400">
            Most people regain the weight when the guidance stops too early. Stay with the group.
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

export default CommunityOffer;
