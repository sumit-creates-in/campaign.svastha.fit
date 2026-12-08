/**
 * 12-week offer (/join, /12-week-offer): what Sumit sells at the end of the
 * Master Class from 13 Dec 2026 (Sumit, 8 Dec: "only two plans: 12-week Group,
 * starts Sun 3 Jan; 12-week Personalized, starts any time". No 21-day offer).
 *
 *   12-Week Group        = app package "Sumit's Community", 3 months
 *                          (7ee5f650-f068-46f5-822d-fd56f086e54d, ₹4,999) + the
 *                          batch that starts Sun 3 Jan 2027 (WhatsApp group + app challenge)
 *   12-Week Personalized = app package "Human Coach + Group Classes", 3 months
 *                          (b1700000-0000-4000-8000-000000000403, ₹6,999), starts any time
 *
 * Prices confirmed by Sumit on 8 Dec 2026 (flash ₹2,990 / ₹5,990, then ₹3,490 / ₹6,490 until
 * midnight). Change them here only: every price and every Razorpay page on /join reads from this file.
 *
 * Every Razorpay page carries a required plan field whose key marks the plan in
 * the payment notes (`plan_12w_group` / `plan_12w_personalized`); the page
 * prefills it through the query string. Pages and their ids are listed in
 * marketing/project-brain/claude/events/2026-12-13-masterclass.md.
 *
 * Flash: Supabase row `mc13dec` (campaign_flash_offers), only inside the window.
 */

export interface TwelveWeekPlan {
  id: "group" | "personalized";
  name: string;
  appName: string;
  tagline: string;
  startLabel: string;
  planField: "plan_12w_group" | "plan_12w_personalized";
  planValue: string;
  regularPrice: string;
  regularPage: string;
  offerPrice: string;
  offerPage: string;
  flashPrice: string;
  flashPage: string;
  features: string[];
  bestFor: string[];
}

export const TWELVE_WEEK_FLASH_ID = "mc13dec";

/** Day 1 of the 12-week Group batch (B159). */
export const TWELVE_WEEK_GROUP_START = "Sunday, 3 January 2027";
export const TWELVE_WEEK_GROUP_START_SHORT = "Sun 3 Jan";

/**
 * Razorpay page ids. "__RZP_…__" placeholders are replaced with the real
 * pl_… ids once the pages are created (with Sumit's yes on the prices).
 */
// Until a page id is filled in, the button opens a WhatsApp chat with the team instead of a broken link.
const page = (id: string) => (id.startsWith("__") ? "" : `https://pages.razorpay.com/${id}/view`);
const SUPPORT_WHATSAPP = "917208683034";

export const TWELVE_WEEK_PLANS: readonly TwelveWeekPlan[] = [
  {
    id: "group",
    name: "12-Week Group",
    appName: "Sumit's Community — 3 months",
    tagline: "12 weeks with Sumit, the classes and the group",
    startLabel: `Starts ${TWELVE_WEEK_GROUP_START}`,
    planField: "plan_12w_group",
    planValue: "12 Week Group",
    regularPrice: "₹4,999",
    regularPage: page("__RZP_12W_GROUP_REGULAR__"),
    offerPrice: "₹3,490",
    offerPage: page("__RZP_12W_GROUP_OFFER__"),
    flashPrice: "₹2,990",
    flashPage: page("__RZP_12W_GROUP_FLASH__"),
    features: [
      "12 weeks with the New Year batch — starts " + TWELVE_WEEK_GROUP_START,
      "The group weekly diet plan: daal, chawal, roti, sabji",
      "Your intermittent fasting windows, week by week",
      "Live group yoga classes, Monday to Friday, + recordings",
      "Weekly community meet with Sumit + Sumit's voice notes",
      "Dietitian follow-ups and the batch WhatsApp group",
      "Mini, your AI Coach, and the weight tracker in the Svastha app",
    ],
    bestFor: [
      "You are generally healthy",
      `You can start with the batch on ${TWELVE_WEEK_GROUP_START_SHORT}`,
      "You like following a plan together with a group",
    ],
  },
  {
    id: "personalized",
    name: "12-Week Personalized",
    appName: "Human Coach + Group Classes — 3 months",
    tagline: "Your own dietitian for 12 weeks — start any day",
    startLabel: "Starts within 48 hours",
    planField: "plan_12w_personalized",
    planValue: "12 Week Personalized",
    regularPrice: "₹6,999",
    regularPage: page("__RZP_12W_PERS_REGULAR__"),
    offerPrice: "₹6,490",
    offerPage: page("__RZP_12W_PERS_OFFER__"),
    flashPrice: "₹5,990",
    flashPage: page("__RZP_12W_PERS_FLASH__"),
    features: [
      "A dedicated dietitian from the Svastha team",
      "Weekly diet plans built around your body, routine and food",
      "Weekly follow-up with your dietitian",
      "Live group yoga classes, Monday to Friday, + recordings",
      "Weekly community meet with Sumit + Sumit's voice notes",
      "Mini, your AI Coach, and the weight tracker in the Svastha app",
    ],
    bestFor: [
      "You are managing thyroid, PCOS, sugar or BP",
      "You want to start now, not wait for the batch",
      "You have tried before and stalled",
      "You want a person accountable to you",
    ],
  },
] as const;

/**
 * Master Class price: from the start of the class (Sun 13 Dec, 11:00 AM IST)
 * until 12 midnight (IST). Sumit's 15-minute flash runs inside this window.
 * Outside it /join shows the regular prices.
 */
export const TWELVE_WEEK_OFFER_WINDOW = {
  opensAt: Date.parse("2026-12-13T11:00:00+05:30"),
  closesAt: Date.parse("2026-12-14T00:00:00+05:30"),
};

export function isTwelveWeekOfferLive(now: number = Date.now()): boolean {
  return now >= TWELVE_WEEK_OFFER_WINDOW.opensAt && now < TWELVE_WEEK_OFFER_WINDOW.closesAt;
}

/** Adds the plan marker to a Razorpay page URL (%20, not "+": Razorpay shows "+" literally). */
export function twelveWeekCheckoutUrl(plan: TwelveWeekPlan, pageUrl: string): string {
  if (!pageUrl) {
    const text = `Hi, I want to join the ${plan.name} plan.`;
    return `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(text)}`;
  }
  return `${pageUrl}?${plan.planField}=${encodeURIComponent(plan.planValue)}`;
}

/** WhatsApp group of the 12-week Group batch (B159). Placeholder until Sumit creates it. */
export const TWELVE_WEEK_GROUP_WHATSAPP = "https://chat.whatsapp.com/__B159_GROUP__";
