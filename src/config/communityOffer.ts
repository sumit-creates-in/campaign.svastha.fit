/**
 * Sumit's Community offer (/join, and /6-month-offer on 13 Dec): what Sumit sells at the end of the
 * Master Class from Sun 13 Dec 2026 (owner decision 12 Dec 2026, docs\DECISIONS.md). It replaces the
 * 12-week Group / Personalized offer. Only two plans: Sumit's Community 3 months and 6 months.
 *
 *   Flash (15 min)                     3m ₹2,990  · 6m ₹4,990   + 1 month extra
 *   Master Class price (until 12 am)   3m ₹3,990  · 6m ₹5,990   + 1 month extra
 *   Regular (any other time)           3m ₹4,999  · 6m ₹7,999   (no extra month)
 *
 * From Sun 3 Jan 2027 (Sumit, 30 Dec 2026): 5% GST comes on top of the flash and the workshop price. The Razorpay pages
 * carry the full amount (₹3,139.50 / ₹5,239.50 in the flash, ₹4,189.50 / ₹6,289.50 until midnight).
 * The pages without GST of 13 and 16 Dec: pl_UB5GSUlV0aoI7A, pl_UB5I5RGsLqfLWi, pl_TulfbMw51mg1F0, pl_UB5LoIi3quB8Re.
 *
 * Every buyer gets the "Grocery List for Weight Loss" (PDF); 6-month buyers also get a 1-on-1 call
 * with Sumit (Mini books it). The plan switches on by itself after paying (svastha-app SQL cm20); the start day is
 * set with Mini. Sumit's Community has NO dietitian (owner, 11 Dec 2026).
 * Never write "free" on these pages (owner rule).
 *
 * The price windows (flash = last 15 minutes of each class OR Sumit's button, row mc13dec; Master Class
 * price until midnight) are unchanged and still live in twelveWeekOffer.ts (TWELVE_WEEK_CLASSES).
 *
 * Razorpay pages: ONE object below (COMMUNITY_PAGE_IDS). "__RZP_…__" = not made yet; until an id is
 * filled in, that button opens a WhatsApp chat with the team instead of a broken link. Fill them with
 * marketing\project-brain\claude\events\mc-community-offer\fill-ids.py. Each page has a required plan
 * field (key below), prefilled through the query string (%20, not "+").
 */

export type CommunityTier = "flash" | "mc" | "regular";

/** The 6 Razorpay page ids. Keys: c3/c6 = 3 / 6 months; flash / mc (Master Class price) / reg. */
export const COMMUNITY_PAGE_IDS = {
  c3_flash: "pl_UI9Ni20JkcK0Y9", // ₹2,990 + GST · plan_3m_community   → /community-confirm-3m
  c3_mc: "pl_UGvn2BreQTXJts", //    ₹3,990 + GST · plan_3m_community   → /community-confirm-3m
  c3_reg: "pl_UB5KHPme7mQRiB", //     ₹4,999 · plan_3m_community_regular → /community-confirm-3m
  c6_flash: "pl_UI9PE0r2S14xre", // ₹4,990 + GST · plan_6m_community   → /6-month-confirm
  c6_mc: "pl_UGvo3HUEzjUPxj", //    ₹5,990 + GST · plan_6m_community   → /6-month-confirm
  c6_reg: "pl_UB5NuVxyMo9jhL", //     ₹7,999 · plan_6m_community_regular → /6-month-confirm
} as const;

const page = (id: string) => (id.startsWith("__") ? "" : `https://pages.razorpay.com/${id}/view`);
const SUPPORT_WHATSAPP = "917208683034";

export const COMMUNITY_EXTRA = "+1 month extra";
export const COMMUNITY_GROCERY_PDF = "/grocery-list-for-weight-loss.pdf";

interface TierInfo {
  price: string;
  /** Set = 5% GST comes on top of `price`; this is the full amount on the Razorpay page. */
  withGst?: string;
  page: string;
  planField: string;
  planValue: string;
}

export interface CommunityPlan {
  id: "c3" | "c6";
  months: 3 | 6;
  name: string;
  tagline: string;
  tiers: Record<CommunityTier, TierInfo>;
  features: string[];
  bestFor: string[];
}

/** Features of Sumit's Community (3m and 6m are the same; same words as the ₹199 week on the workshop page). No dietitian. */
const COMMUNITY_FEATURES = [
  "Mini, your personal weight loss AI coach: call or message her any time",
  "Personalised diet plan with your home food, made by Mini",
  "Live group yoga classes + recordings",
  "Sumit's daily voice notes in the WhatsApp group",
  "Live session with Sumit every Sunday at 12 PM",
  "Mini's daily check-ins",
  "Fasting tracker and weight tracker",
  "Grocery List for Weight Loss",
];

export const COMMUNITY_PLANS: readonly CommunityPlan[] = [
  {
    id: "c3",
    months: 3,
    name: "Sumit's Community — 3 months",
    tagline: "3 months with Sumit, the classes and the group",
    tiers: {
      flash: {
        price: "₹2,990",
        withGst: "₹3,139.50",
        page: page(COMMUNITY_PAGE_IDS.c3_flash),
        planField: "plan_3m_community",
        planValue: "Community 3 Months + 1 month extra",
      },
      mc: {
        price: "₹3,990",
        withGst: "₹4,189.50",
        page: page(COMMUNITY_PAGE_IDS.c3_mc),
        planField: "plan_3m_community",
        planValue: "Community 3 Months + 1 month extra",
      },
      regular: {
        price: "₹4,999",
        page: page(COMMUNITY_PAGE_IDS.c3_reg),
        planField: "plan_3m_community_regular",
        planValue: "Community 3 Months",
      },
    },
    features: COMMUNITY_FEATURES,
    bestFor: [
      "You want to start and build the habit",
      "You like following a plan together with a group",
    ],
  },
  {
    id: "c6",
    months: 6,
    name: "Sumit's Community — 6 months",
    tagline: "6 months to make it your normal — plus a 1-on-1 call with Sumit",
    tiers: {
      flash: {
        price: "₹4,990",
        withGst: "₹5,239.50",
        page: page(COMMUNITY_PAGE_IDS.c6_flash),
        planField: "plan_6m_community",
        planValue: "Community 6 Months + 1 month extra",
      },
      mc: {
        price: "₹5,990",
        withGst: "₹6,289.50",
        page: page(COMMUNITY_PAGE_IDS.c6_mc),
        planField: "plan_6m_community",
        planValue: "Community 6 Months + 1 month extra",
      },
      regular: {
        price: "₹7,999",
        page: page(COMMUNITY_PAGE_IDS.c6_reg),
        planField: "plan_6m_community_regular",
        planValue: "Community 6 Months",
      },
    },
    features: [...COMMUNITY_FEATURES, "A 1-on-1 call with Sumit"],
    bestFor: [
      "You want the most value",
      "You want time to make the new way of eating your normal",
      "You want a 1-on-1 call with Sumit",
    ],
  },
] as const;

/** "3 months + 1 month extra" on offer prices, "3 months" on the regular price. */
export function communityDurationLabel(plan: CommunityPlan, tier: CommunityTier): string {
  return tier === "regular" ? `${plan.months} months` : `${plan.months} months ${COMMUNITY_EXTRA}`;
}

/** Razorpay page URL with the plan field prefilled, or the WhatsApp chat while the page id is a placeholder. */
export function communityCheckoutUrl(plan: CommunityPlan, tier: CommunityTier): string {
  const t = plan.tiers[tier];
  if (!t.page) {
    const text = `Hi, I want to join ${plan.name} (${t.price}).`;
    return `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(text)}`;
  }
  return `${t.page}?${t.planField}=${encodeURIComponent(t.planValue)}`;
}
