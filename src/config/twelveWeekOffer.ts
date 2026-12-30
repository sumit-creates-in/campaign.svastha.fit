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
 * Flash (Sumit, 10 Dec 2026: same offer for the 13, 16 and 20 Dec classes): the flash price shows by
 * itself in the last 15 minutes of each class (TWELVE_WEEK_CLASSES[].flashFrom/flashUntil), or when
 * Sumit presses the Flash Offer Button (Supabase row `mc13dec`, campaign_flash_offers), whichever is on.
 * Flash buyers get 2 bonus weeks (14 weeks). The flash pages carry their own marker
 * (`plan_12w_group_flash` / `plan_12w_personalized_flash`) so the app's ops card, the automator
 * and the CRM can see the bonus.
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
  /** Marker of the flash page (its own key, so the 2 bonus weeks can be seen downstream). */
  flashPlanField: "plan_12w_group_flash" | "plan_12w_personalized_flash";
  flashPlanValue: string;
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
export const SUPPORT_WHATSAPP = "917208683034";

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
    regularPage: page("pl_UAHvfGMxiBpliJ"),
    offerPrice: "₹3,490",
    offerPage: page("pl_UAHtQc2DOhOr1F"),
    flashPrice: "₹2,990",
    flashPage: page("pl_UAHq1CofwVdX3P"),
    flashPlanField: "plan_12w_group_flash",
    flashPlanValue: "12 Week Group + 2 bonus weeks",
    features: [
      "12 weeks with the New Year batch — starts " + TWELVE_WEEK_GROUP_START,
      "The group weekly diet plan: daal, chawal, roti, sabji",
      "Your intermittent fasting windows, week by week",
      "Live group yoga classes, Monday to Friday, + recordings",
      "Weekly community meet with Sumit + Sumit's voice notes",
      "The batch WhatsApp group",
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
    regularPage: page("pl_UAI3042oufeQLY"),
    offerPrice: "₹6,490",
    offerPage: page("pl_UAI0nixhX4HME7"),
    flashPrice: "₹5,990",
    flashPage: page("pl_UAHxzvzuR3GZrN"),
    flashPlanField: "plan_12w_personalized_flash",
    flashPlanValue: "12 Week Personalized + 2 bonus weeks",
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

/** Weeks a flash buyer gets (12 + 2 bonus weeks). */
export const TWELVE_WEEK_FLASH_BONUS_LABEL = "14 weeks (12 + 2 bonus weeks)";

/**
 * One entry per Master Class (Sumit, 10 Dec 2026: the same offer for all three).
 * - Master Class price: from the class start until 12 midnight IST that day.
 * - Flash price: the last 15 minutes of the 90-minute class (class plan: Sumit pitches at the end).
 *   If Sumit runs late he can still press the Flash Offer Button (row `mc13dec`), which gives a
 *   fresh 15 minutes inside the Master Class window.
 * Outside every window /join shows the regular prices.
 * To add a class: one more line here (and its time in the after-class BotPlus posts).
 */
export const TWELVE_WEEK_CLASSES: readonly {
  label: string;
  opensAt: number;
  flashFrom: number;
  flashUntil: number;
  closesAt: number;
}[] = [
  {
    label: "Sun 13 Dec, 11:00 AM",
    opensAt: Date.parse("2026-12-13T11:00:00+05:30"),
    flashFrom: Date.parse("2026-12-13T12:15:00+05:30"),
    flashUntil: Date.parse("2026-12-13T12:30:00+05:30"),
    closesAt: Date.parse("2026-12-14T00:00:00+05:30"),
  },
  {
    label: "Wed 16 Dec, 7:30 PM",
    opensAt: Date.parse("2026-12-16T19:30:00+05:30"),
    flashFrom: Date.parse("2026-12-16T20:45:00+05:30"),
    flashUntil: Date.parse("2026-12-16T21:00:00+05:30"),
    closesAt: Date.parse("2026-12-17T00:00:00+05:30"),
  },
  {
    // Sumit, 30 Dec 2026: this workshop only (10 Jan has no offer yet). 5% GST on top, see communityOffer.ts.
    label: "Sun 3 Jan, 9:30 AM",
    opensAt: Date.parse("2027-01-03T09:30:00+05:30"),
    flashFrom: Date.parse("2027-01-03T10:45:00+05:30"),
    flashUntil: Date.parse("2027-01-03T11:00:00+05:30"),
    closesAt: Date.parse("2027-01-04T00:00:00+05:30"),
  },
];

/** Kept for older imports: the first class's window. */
export const TWELVE_WEEK_OFFER_WINDOW = {
  opensAt: TWELVE_WEEK_CLASSES[0].opensAt,
  closesAt: TWELVE_WEEK_CLASSES[0].closesAt,
};

export function isTwelveWeekOfferLive(now: number = Date.now()): boolean {
  return TWELVE_WEEK_CLASSES.some((c) => now >= c.opensAt && now < c.closesAt);
}

/** Seconds left in a scheduled flash (last 15 min of a class), or 0. */
export function twelveWeekScheduledFlashSecondsLeft(now: number = Date.now()): number {
  const c = TWELVE_WEEK_CLASSES.find((k) => now >= k.flashFrom && now < k.flashUntil);
  return c ? Math.ceil((c.flashUntil - now) / 1000) : 0;
}

/** Adds the plan marker to a Razorpay page URL (%20, not "+": Razorpay shows "+" literally). */
export function twelveWeekCheckoutUrl(plan: TwelveWeekPlan, pageUrl: string, flash = false): string {
  if (!pageUrl) {
    const text = `Hi, I want to join the ${plan.name} plan.`;
    return `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(text)}`;
  }
  const field = flash ? plan.flashPlanField : plan.planField;
  const value = flash ? plan.flashPlanValue : plan.planValue;
  return `${pageUrl}?${field}=${encodeURIComponent(value)}`;
}

/**
 * WhatsApp group of the 12-week Group batch (B159). Placeholder until Sumit creates it: while it is
 * a placeholder the confirmation page shows no group button (the team sends the link instead).
 */
export const TWELVE_WEEK_GROUP_WHATSAPP = "https://chat.whatsapp.com/__B159_GROUP__";
export const TWELVE_WEEK_GROUP_WHATSAPP_READY = !TWELVE_WEEK_GROUP_WHATSAPP.includes("__");
