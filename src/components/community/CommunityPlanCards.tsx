import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check, ArrowRight } from "lucide-react";
import {
  COMMUNITY_PLANS,
  communityCheckoutUrl,
  communityDurationLabel,
  type CommunityPlan,
  type CommunityTier,
} from "@/config/communityOffer";

/**
 * The 2 Sumit's Community cards (3 months / 6 months), the bottom buttons and the sticky bar.
 * Used by /join (CommunityOffer) and /6-month-offer (SixMonthOffer). The page decides the tier
 * (flash / mc / regular); prices, "+1 month extra" and Razorpay links come from communityOffer.ts.
 */

export function trackCommunityCheckout(plan: CommunityPlan, tier: CommunityTier, source: string) {
  try {
    const fbq = (window as unknown as { fbq?: (...a: unknown[]) => void }).fbq;
    if (typeof fbq === "function") {
      fbq("track", "InitiateCheckout", {
        value: Number(plan.tiers[tier].price.replace(/[^\d]/g, "")),
        currency: "INR",
        content_name: `${source} — ${plan.name}`,
      });
    }
  } catch {
    /* tracking must never block the sale */
  }
}

const tierNote: Record<CommunityTier, string> = {
  flash: " · Live flash price",
  mc: "",
  regular: "",
};

export const CommunityPlanCards = ({
  tier,
  offerNote,
  source,
}: {
  tier: CommunityTier;
  /** Shown after "+1 month extra" on offer prices outside the flash, e.g. "Master Class price". */
  offerNote: string;
  source: string;
}) => (
  <section id="plans" className="scroll-mt-4 px-5 pb-4">
    <div className="mx-auto grid max-w-5xl gap-5 md:grid-cols-2 md:gap-6">
      {COMMUNITY_PLANS.map((plan, i) => {
        const dark = plan.id === "c6";
        const t = plan.tiers[tier];
        const offer = tier !== "regular";
        return (
          <motion.div
            key={plan.id}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.45, delay: i * 0.08 }}
            className={`relative overflow-hidden rounded-3xl border-2 ${
              dark ? "border-gray-950 bg-gray-950" : "border-emerald-500 bg-white"
            }`}
          >
            {dark && (
              <div className="absolute right-0 top-0 rounded-bl-xl bg-emerald-500 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                Best value
              </div>
            )}
            <div className="p-6 md:p-7">
              <p className={`text-[11px] font-bold uppercase tracking-[0.18em] ${dark ? "text-emerald-400" : "text-emerald-600"}`}>
                {plan.months} months · Start any day
              </p>
              <h2 className={`mt-2 text-2xl font-extrabold leading-snug ${dark ? "text-white" : "text-gray-950"}`}>
                {plan.tagline}
              </h2>

              <div className="mt-5 flex flex-wrap items-baseline gap-3">
                {offer && (
                  <span className={`text-xl font-semibold line-through ${dark ? "text-gray-500" : "text-gray-400"}`}>
                    {plan.tiers.regular.price}
                  </span>
                )}
                <span className={`text-5xl font-extrabold tracking-tight ${dark ? "text-white" : "text-gray-950"}`}>
                  {t.price}
                </span>
                {t.withGst && (
                  <span className={`text-base font-bold ${dark ? "text-gray-300" : "text-gray-600"}`}>+ 5% GST</span>
                )}
              </div>
              <p className={`mt-1.5 text-sm font-semibold ${dark ? "text-gray-400" : "text-gray-500"}`}>
                {communityDurationLabel(plan, tier)}
                {tier === "flash" ? tierNote.flash : offer && offerNote ? ` · ${offerNote}` : ""}
              </p>
              {t.withGst && (
                <p className={`mt-1 text-sm ${dark ? "text-gray-300" : "text-gray-700"}`}>You pay {t.withGst} with GST</p>
              )}

              <a
                href={communityCheckoutUrl(plan, tier)}
                target="_blank"
                rel="noopener noreferrer"
                data-plan={plan.id}
                data-tier={tier}
                onClick={() => trackCommunityCheckout(plan, tier, source)}
                className={`mt-6 flex w-full items-center justify-center gap-2 rounded-full px-6 py-4 text-base font-extrabold transition-transform duration-200 hover:scale-[1.02] md:text-lg ${
                  dark ? "bg-emerald-500 text-white hover:bg-emerald-400" : "bg-gray-950 text-white hover:bg-gray-800"
                }`}
              >
                {t.withGst ? `Join for ${t.price} + GST` : `Join ${plan.months} months — ${t.price}`}
                <ArrowRight className="h-4 w-4" />
              </a>

              <ul className="mt-6 space-y-3">
                {plan.features.map((f) => (
                  <li key={f} className="flex gap-2.5">
                    <Check className={`mt-0.5 h-4 w-4 flex-shrink-0 ${dark ? "text-emerald-400" : "text-emerald-600"}`} strokeWidth={3} />
                    <span className={`text-sm leading-relaxed ${dark ? "text-gray-300" : "text-gray-700"}`}>{f}</span>
                  </li>
                ))}
                {offer && (
                  <li className="flex gap-2.5">
                    <Check className={`mt-0.5 h-4 w-4 flex-shrink-0 ${dark ? "text-emerald-400" : "text-emerald-600"}`} strokeWidth={3} />
                    <span className={`text-sm font-bold leading-relaxed ${dark ? "text-white" : "text-gray-950"}`}>
                      +1 month extra ({plan.months + 1} months in total)
                    </span>
                  </li>
                )}
              </ul>

              <div className={`mt-6 rounded-2xl p-4 ${dark ? "bg-white/5" : "bg-emerald-50/70"}`}>
                <p className={`text-[10px] font-bold uppercase tracking-[0.16em] ${dark ? "text-emerald-400" : "text-emerald-700"}`}>
                  Choose this if
                </p>
                <ul className="mt-2.5 space-y-1.5">
                  {plan.bestFor.map((b) => (
                    <li key={b} className={`text-sm ${dark ? "text-gray-300" : "text-gray-700"}`}>{b}</li>
                  ))}
                </ul>
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  </section>
);

/** The two big price buttons in the dark closing section. */
export const CommunityBottomButtons = ({ tier, source }: { tier: CommunityTier; source: string }) => (
  <div className="mt-8 grid gap-3 sm:grid-cols-2">
    {COMMUNITY_PLANS.map((plan) => (
      <a
        key={plan.id}
        href={communityCheckoutUrl(plan, tier)}
        target="_blank"
        rel="noopener noreferrer"
        data-plan={plan.id}
        data-tier={tier}
        onClick={() => trackCommunityCheckout(plan, tier, source)}
        className={`flex flex-col items-center justify-center rounded-2xl px-5 py-4 font-extrabold transition-transform duration-200 hover:scale-[1.02] ${
          plan.id === "c6" ? "bg-emerald-500 text-white hover:bg-emerald-400" : "bg-white text-gray-950 hover:bg-gray-100"
        }`}
      >
        <span className="text-[11px] font-bold uppercase tracking-[0.16em] opacity-70">
          {communityDurationLabel(plan, tier)}
        </span>
        <span className="mt-1 text-2xl">
          {plan.tiers[tier].price}
          {plan.tiers[tier].withGst && <span className="ml-1.5 text-sm font-bold opacity-80">+ 5% GST</span>}
        </span>
      </a>
    ))}
  </div>
);

export const CommunityStickyBar = ({ tier, source }: { tier: CommunityTier; source: string }) => {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 900);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  if (!show) return null;
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-800 bg-gray-950/95 px-3 py-3 backdrop-blur">
      <div className="mx-auto flex max-w-3xl gap-2.5">
        {COMMUNITY_PLANS.map((plan) => (
          <a
            key={plan.id}
            href={communityCheckoutUrl(plan, tier)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackCommunityCheckout(plan, tier, source)}
            className={`flex flex-1 flex-col items-center rounded-xl px-3 py-2.5 leading-tight transition-transform duration-200 active:scale-[0.98] ${
              plan.id === "c6" ? "bg-emerald-500 text-white" : "bg-white text-gray-950"
            }`}
          >
            <span className="text-[9px] font-bold uppercase tracking-[0.14em] opacity-70">{plan.months} months</span>
            <span className="whitespace-nowrap text-lg font-extrabold">
              {plan.tiers[tier].price}
              {plan.tiers[tier].withGst && <span className="ml-1 text-[11px] font-bold opacity-80">+ GST</span>}
            </span>
          </a>
        ))}
      </div>
    </div>
  );
};
