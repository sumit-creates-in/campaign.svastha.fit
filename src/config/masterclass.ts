/**
 * Ultimate 21 Day Weight Loss Challenge — Master Class
 * Single source of truth for dates, pricing, copy and payment config.
 * Change values here; every section on the page reads from this file.
 */

// ─── Sessions ─────────────────────────────────────────────────────────────────
/**
 * Every Master Class in the current run, oldest first. The page always shows
 * the NEXT session: a session stays "current" until 60 minutes after it starts
 * (so late joiners still land in the right group), then the page rolls over to
 * the following one by itself. No redeploy between sessions.
 *
 * Each session has its own WhatsApp group — the Zoom link and reminders go out
 * there. The SVASTHA Automator "RazorPay Payment Captured" Master Class (₹49–₹99) branch sends the
 * same group link, and is switched over at the same moment.
 */
export interface MasterClassSession {
  /** ISO 8601 with IST offset. */
  startsAt: string;
  dateLabel: string;
  /** Optional — defaults to "9:30 AM IST" (the Sunday-morning slot). */
  timeLabel?: string;
  whatsappGroupUrl: string;
  /**
   * Optional (ISO 8601, IST). The date shows in Register only from this moment,
   * so a push can go live early and the date appears by itself.
   */
  bookableFrom?: string;
  /** Optional (ISO 8601, IST). Register closes this date at that moment instead of 60 minutes after the start. */
  bookableUntil?: string;
}

/**
 * Sunday 3 January 2027, 9:30 AM (Sumit, 22 Dec 2026). Paste the class WhatsApp group invite link here:
 * while it is empty the date is not offered and Register keeps saying "New date coming soon".
 */
const JAN3_GROUP_URL: string = "https://chat.whatsapp.com/CEqFFtedClXGDiDcdxf9EU";

/**
 * Sunday 10 January 2027, 9:30 AM (Sumit, 30 Dec 2026: list it on Sunday 3 January, about 9 to 9:30 AM).
 * Paste the group invite link here: the page then moves from 3 January to 10 January by itself at SWITCH_TO_JAN10.
 * While it is empty nothing changes.
 */
const JAN10_GROUP_URL: string = "";
const SWITCH_TO_JAN10 = "2027-01-03T09:30:00+05:30";

export const SESSIONS: readonly MasterClassSession[] = [
  {
    startsAt: "2026-10-15T19:30:00+05:30",
    dateLabel: "Thursday, 15 October 2026",
    whatsappGroupUrl: "https://chat.whatsapp.com/LrLUN2UfvPI2G3vdtc8s3m",
  },
  {
    startsAt: "2026-10-20T19:30:00+05:30",
    dateLabel: "Tuesday, 20 October 2026",
    whatsappGroupUrl: "https://chat.whatsapp.com/H3mAtQ9892O5LVjrG0xBxa",
  },
  {
    startsAt: "2026-10-25T09:30:00+05:30",
    dateLabel: "Sunday, 25 October 2026",
    whatsappGroupUrl: "https://chat.whatsapp.com/DkwXZLX6yDLIp3gTqtkDf9",
  },
  {
    // Extra weekday-evening Master Class (Sumit, 27 Oct). Same WhatsApp group
    // as the 22 Nov session (B111); registrants also keep a seat for 22 Nov.
    startsAt: "2026-10-30T19:30:00+05:30",
    dateLabel: "Friday, 30 October 2026",
    timeLabel: "7:30 PM IST",
    whatsappGroupUrl: "https://chat.whatsapp.com/CuLcTIYGt3mKxz4Hj01Kic",
  },
  {
    // Extra Sunday Master Class (Sumit, 10 Nov): own WhatsApp group. Sells the
    // early-bird into B157 (22 Nov) with a lower class price (see OFFER windows).
    startsAt: "2026-11-15T09:30:00+05:30",
    dateLabel: "Sunday, 15 November 2026",
    whatsappGroupUrl: "https://chat.whatsapp.com/JQCVTG8WvMc8T5GqbKsGCh",
  },
  {
    // Extra Wednesday-evening Master Class (Sumit, 15 Nov). Its own WhatsApp
    // group; registrants also keep a seat for the 22 Nov class.
    startsAt: "2026-11-18T19:30:00+05:30",
    dateLabel: "Wednesday, 18 November 2026",
    timeLabel: "7:30 PM IST",
    whatsappGroupUrl: "https://chat.whatsapp.com/KmV3SWAXavGENm1xz7KDgL",
  },
  {
    // Master Class + B157 Orientation (Sumit, 15 Nov). Its own WhatsApp group
    // from 19 Nov (Sumit); earlier registrants are in the 15 / 18 Nov groups.
    startsAt: "2026-11-22T09:30:00+05:30",
    dateLabel: "Sunday, 22 November 2026",
    whatsappGroupUrl: "https://chat.whatsapp.com/KHRPiO51puTDhLhEvZv3Wu",
  },
  {
    // Wednesday-evening Master Class for B158 (Sumit, 25 Nov). Same WhatsApp
    // group as the B158 batch (Sumit gave one link for both).
    startsAt: "2026-12-02T19:30:00+05:30",
    dateLabel: "Wednesday, 2 December 2026",
    timeLabel: "7:30 PM IST",
    whatsappGroupUrl: "https://chat.whatsapp.com/HgJSITXWVgwL9csvoD0rzi",
  },
  {
    // Sunday Master Class (Sumit, 8 Dec 2026): 11:00 AM, after the B157 closing
    // (8:30) and B158 Week 2 (9:30). Sells only the two 12-week plans (/join).
    // Own WhatsApp group (Sumit, 8 Dec 2026).
    startsAt: "2026-12-13T11:00:00+05:30",
    dateLabel: "Sunday, 13 December 2026",
    timeLabel: "11:00 AM IST",
    whatsappGroupUrl: "https://chat.whatsapp.com/HYdO3tS890zLS7ogkgqkr6",
  },
  {
    // Wednesday-evening Master Class (Sumit, 10 Dec 2026). Offered as a date
    // choice inside Register next to 13 Dec. Own WhatsApp group.
    startsAt: "2026-12-16T19:30:00+05:30",
    dateLabel: "Wednesday, 16 December 2026",
    timeLabel: "7:30 PM IST",
    whatsappGroupUrl: "https://chat.whatsapp.com/LiyfGLCmkNv0QygcGcw4L2",
  },
  // Sun 20 Dec 2026 9:30 AM was cancelled by Sumit on 19 Dec 2026.
  ...(JAN3_GROUP_URL
    ? [
        {
          startsAt: "2027-01-03T09:30:00+05:30",
          dateLabel: "Sunday, 3 January 2027",
          timeLabel: "9:30 AM IST",
          whatsappGroupUrl: JAN3_GROUP_URL,
          ...(JAN10_GROUP_URL ? { bookableUntil: SWITCH_TO_JAN10 } : {}),
        },
      ]
    : []),
  ...(JAN10_GROUP_URL
    ? [
        {
          startsAt: "2027-01-10T09:30:00+05:30",
          dateLabel: "Sunday, 10 January 2027",
          timeLabel: "9:30 AM IST",
          whatsappGroupUrl: JAN10_GROUP_URL,
          bookableFrom: SWITCH_TO_JAN10,
        },
      ]
    : []),
];

/** How long after the start a session still counts as the current one. */
const ROLLOVER_AFTER_MS = 60 * 60 * 1000;

/** When Register closes for this session (ms). */
function closesAt(s: MasterClassSession): number {
  return s.bookableUntil ? new Date(s.bookableUntil).getTime() : new Date(s.startsAt).getTime() + ROLLOVER_AFTER_MS;
}

/** The session a visitor registering right now is joining. */
export function currentSession(now: number = Date.now()): MasterClassSession {
  return (
    SESSIONS.find((s) => now < closesAt(s)) ??
    SESSIONS[SESSIONS.length - 1]
  );
}

const SESSION = currentSession();

/**
 * Every session a visitor can still pick in Register (10 Dec 2026, Sumit: the
 * page and the ads show no date; the visitor chooses one of these). Same
 * cut-off as the rollover, so a class stays bookable until an hour in.
 */
export function openSessions(now: number = Date.now()): MasterClassSession[] {
  const open = SESSIONS.filter(
    (s) =>
      now < closesAt(s) &&
      (!s.bookableFrom || now >= new Date(s.bookableFrom).getTime()),
  );
  // Empty when no date is announced: Register then says "coming soon" and takes no payment.
  return open;
}

/** "Sun 13 Dec · 11:00 AM IST", used on the date buttons and sent to Razorpay. */
export function shortSessionLabel(s: MasterClassSession): string {
  const d = new Date(s.startsAt);
  const day = d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  return `${day} · ${s.timeLabel ?? "9:30 AM IST"}`;
}

const CHOSEN_SESSION_KEY = "svastha_mc_session";

/** Remember the picked session on this device for the confirmation page. */
export function rememberChosenSession(s: MasterClassSession): void {
  try {
    localStorage.setItem(CHOSEN_SESSION_KEY, s.startsAt);
  } catch {
    /* private mode: the confirmation page falls back to the next session */
  }
}

/** The session picked on this device, or the next one if none / it is unknown. */
export function chosenSession(now: number = Date.now()): MasterClassSession {
  try {
    const iso = localStorage.getItem(CHOSEN_SESSION_KEY);
    const found = iso && SESSIONS.find((s) => s.startsAt === iso);
    if (found) return found;
  } catch {
    /* ignore */
  }
  return currentSession(now);
}

// ─── Session ──────────────────────────────────────────────────────────────────
export const MASTERCLASS = {
  // Until 8 Dec 2026: "Ultimate 21 Day Weight Loss Challenge". From 13 Dec the
  // class pitches the 12-week plans (Sumit, 8 Dec), so the event has its own name.
  // 22 Dec 2026 (Sumit): renamed from "Weight Loss Master Class". "New Year"
  // stays a tag next to the name.
  name: "My Weight Loss Plan",
  /** Second line under the name. */
  nameLine: "Live Workshop with Sumit Sharma",
  /** Third line: people build their own plan; the ₹49 class gives no personal plan. */
  promise: "Learn to build your own plan with home food",
  /** One-line version: page titles, calendar entry. */
  fullName: "My Weight Loss Plan: Live Workshop with Sumit Sharma",
  /** Small tag shown on the event-name banner. */
  tag: "New Year",
  /** What we call the event (Sumit, 22 Dec 2026: "Live Workshop", was "Master Class"). */
  kind: "Live Workshop",
  /** Older US pages only. */
  subtitle: "Master Class",
  /** Shown as the event-name banner under the headline. */
  eventName: "MASTER CLASS",

  /** Drives the countdown and all date displays — from the current session. */
  startsAt: SESSION.startsAt,
  dateLabel: SESSION.dateLabel,
  timeLabel: SESSION.timeLabel ?? "9:30 AM IST",
  durationLabel: "90 minutes",
  platformLabel: "LIVE on Zoom",
  languageLabel: "Hindi + English",

  /** Batch that the Master Class pitches into. */
  challengeStartLabel: "Sunday, 3 January 2027",
} as const;

/** Short form used on the offer page ("Batch starts Monday, 26 October"). */
export const BATCH_START_SHORT = "Monday, 7 December";

// ─── Current India 21 Day batch (what buyers join) ──────────────────────────
/**
 * Read by the post-payment pages for Group (/reg-confirm-group-21wlyc-india)
 * and Personalized (/reg-confirm-personalised-21wlyc-india) buyers in India.
 * Change these three values for every new batch.
 */
export const INDIA_BATCH = {
  // B158 (Sumit, 25 Nov 2026): orientation Sun 6 Dec 9:30 AM, Day 1 Mon 7 Dec.
  // Previous: B157, group HpDgEeX7DtE22BsX4y4h4X, 22 Nov.
  // Group link changed 2 Dec 2026 (Sumit): HgJSITXWVgwL9csvoD0rzi was the old
  // Master Class / previous group, buyers were landing there.
  name: "B158",
  whatsappGroupUrl: "https://chat.whatsapp.com/IgRE8I880e7BVNlIDypVoL",
  /** Starting session (the Sunday live with Sumit). */
  sessionDateLabel: "6th December (Sunday)",
  sessionTimeLabel: "9:30 AM (India Time)",
  /** Day 1 of the batch. */
  day1Label: "Monday, 7th December",
} as const;

// ─── Pricing ──────────────────────────────────────────────────────────────────
export const PRICING = {
  // No struck-out "was" price (Sumit, 8 Dec 2026): the page shows ₹49 only.
  // ₹49 until 19 Nov 2026; Sumit raised the registration fee to ₹99 from the
  // 22 Nov class. The Automator registration branch accepts ₹49 to ₹99.
  // 13 Dec 2026 (Sumit, 8 Dec): back to ₹49 — the Automator Master Class branch
  // matches exactly ₹49 (4900 paise) and the ₹49 page still works.
  price: "₹49",
  priceNumeric: 49,
} as const;

// ─── Payment ──────────────────────────────────────────────────────────────────
/**
 * The Razorpay Payment Page for the ₹99 Master Class registration.
 *
 * IMPORTANT — use the full pages.razorpay.com URL, never the rzp.io short link.
 * Verified in a real browser on 14 Sep 2026: rzp.io/rzp/zWaRqQT redirects here
 * but DROPS the entire query string, so every prefill value is lost. That was
 * why registrants had to retype their details.
 */
export const RAZORPAY_URL = "https://pages.razorpay.com/pl_TOmYLhPmv9SfhQ/view";
// ₹49 page again from 13 Dec 2026. The ₹99 page pl_U25cQ5uz3bHL3v (19 Nov – 2 Dec) stays active, unlinked.

/** Key of the "Master Class date" field on the ₹49 Razorpay page (added 10 Dec 2026). */
export const RAZORPAY_CLASS_DATE_FIELD = "class_date";

export interface PrefillDetails {
  name: string;
  email: string;
  /** 10-digit Indian mobile, no country code. */
  phone: string;
  /**
   * The picked date, e.g. "Wed 16 Dec · 7:30 PM IST". Fills the Razorpay page's
   * "Master Class date" field (key `class_date`), so it lands in the payment
   * notes and the Automator sends that date's WhatsApp group link.
   */
  classDate?: string;
}

/**
 * Builds the Razorpay URL with the registrant's details already filled in.
 *
 * Parameter names verified against the live page — the phone field responds to
 * `mobile`. It does NOT respond to `phone` or `contact`, despite what
 * Razorpay's own docs suggest for Payment Pages.
 */
export function buildRazorpayUrl({
  name,
  email,
  phone,
  classDate,
}: PrefillDetails): string {
  const params = new URLSearchParams({
    name: name.trim(),
    email: email.trim(),
    mobile: phone.trim(),
  });
  if (classDate) params.set(RAZORPAY_CLASS_DATE_FIELD, classDate);
  return `${RAZORPAY_URL}?${params.toString()}`;
}

// ─── Daily yoga classes ───────────────────────────────────────────────────────
// Positioned as the practice that drives the transformation — never as "free".
export const DAILY_PRACTICE = {
  morning: "6:30 AM",
  evening: "5:30 PM",
  days: "Monday to Friday",
} as const;

// ─── Chronic conditions we explicitly welcome ─────────────────────────────────
export const CONDITIONS = [
  "Fatty Liver",
  "PCOS / PCOD",
  "Type 2 Diabetes",
  "Thyroid",
  "Heart & BP Issues",
  "High Cholesterol",
] as const;

// ─── Proof numbers ────────────────────────────────────────────────────────────
// One set of numbers for the whole page. The existing challenge page quotes
// 4067+, 6733+ and 256+ in different components — contradictions like that are
// exactly what damages credibility, so everything here reads from one place.
export const PROOF = {
  transformations: "6,700+",
  instagramFollowers: "131K",
  yearsExperience: "10+",
} as const;

// ─── Chat ─────────────────────────────────────────────────────────────────────
/**
 * No WhatsApp anywhere on this page — Sumit wants visitors returned to the
 * platform they arrived from, with Instagram as the fallback.
 */
export const SOCIAL = {
  instagramHandle: "sumit_sharma_coach",
  instagramProfile: "https://www.instagram.com/sumit_sharma_coach/",
  /** ig.me opens a direct-message thread rather than the profile grid. */
  instagramDirect: "https://ig.me/m/sumit_sharma_coach",

  facebookHandle: "yogabysumit",
  facebookProfile: "https://www.facebook.com/yogabysumit",
  /** m.me opens a Messenger thread. */
  facebookDirect: "https://m.me/yogabysumit",
} as const;

// ─── Post-payment ─────────────────────────────────────────────────────────────
/**
 * The WhatsApp group every paid registrant must join — the Zoom link and all
 * reminders go out here. Shown only on the confirmation page, which Razorpay
 * redirects to after a successful payment.
 */
export const WHATSAPP_GROUP_URL = SESSION.whatsappGroupUrl;

export const CHAT_MESSAGE =
  'Hi, I want to know more about the "My Weight Loss Plan" live workshop.';

// ─── The offer ────────────────────────────────────────────────────────────────
/**
 * Everything the post–Master Class offer page reads from.
 *
 * Master Class pricing closes at 11:00 PM IST on the night of the session.
 * After that the page switches itself over to the regular prices and the
 * regular payment links — no edit or redeploy needed. That switch is the whole
 * point: if the price is still there tomorrow, the deadline never works again.
 */

export const OFFER = {
  /** Live from the start of a session until the same time the next day. */
  windowHours: 24,
  deadlineLabel: "midnight on Sunday",
} as const;

/**
 * Fixed offer window for the B157 batch (same pattern Sumit set for B156 on
 * 23 Oct): the Master Class price opens Friday 20 Nov and closes at midnight
 * on Sunday 22 Nov (IST), instead of 24 h after the session. Before and after
 * this window the page shows the regular price. Set new dates every cycle.
 */
type PriceOverride = Partial<
  Pick<OfferPlan, "earlyPrice" | "earlyUrl" | "flashPrice" | "flashUrl">
>;

interface OfferWindow {
  opensAt: number;
  closesAt: number;
  /** Optional per-window prices; anything not given uses OFFER_PLANS. */
  prices?: Partial<Record<OfferPlan["id"], PriceOverride>>;
}

const OFFER_FIXED_WINDOWS: OfferWindow[] = [
  // Sun 15 Nov extra Master Class (Sumit, 10 Nov): class price Group ₹1,290 /
  // Personalized ₹2,290 until midnight; 15-min flash ₹990 / ₹1,990.
  // The ₹1,990 Personalized page is the Human Coach page — its required
  // plan_human_coach field keeps the Automator from treating ₹1,990 as Group.
  {
    opensAt: Date.parse("2026-11-15T00:00:00+05:30"),
    closesAt: Date.parse("2026-11-16T00:00:00+05:30"),
    prices: {
      group: {
        earlyPrice: "₹1,290",
        earlyUrl: "https://pages.razorpay.com/pl_TrgT4iq2FuRZaa/view",
        flashPrice: "₹990",
        // pl_TyMfI09EM3qcvG — created 10 Nov for the 15 Nov flash.
        flashUrl: "https://pages.razorpay.com/pl_TyMfI09EM3qcvG/view",
      },
      personalized: {
        earlyPrice: "₹2,290",
        earlyUrl: "https://pages.razorpay.com/pl_TrgT9LUtmZLFtU/view",
        flashPrice: "₹1,990",
        flashUrl:
          "https://pages.razorpay.com/pl_TspnaK0HgnttUb/view?plan_human_coach=Human%20Coach%20Plan",
      },
    },
  },
  // Wed 18 Nov extra Master Class (Sumit, 15 Nov): same ladder as 15 Nov —
  // 15-min flash ₹990 / ₹1,990, then ₹1,290 / ₹2,290 until midnight.
  {
    opensAt: Date.parse("2026-11-18T00:00:00+05:30"),
    closesAt: Date.parse("2026-11-19T00:00:00+05:30"),
    prices: {
      group: {
        earlyPrice: "₹1,290",
        earlyUrl: "https://pages.razorpay.com/pl_TrgT4iq2FuRZaa/view",
        flashPrice: "₹990",
        flashUrl: "https://pages.razorpay.com/pl_TyMfI09EM3qcvG/view",
      },
      personalized: {
        earlyPrice: "₹2,290",
        earlyUrl: "https://pages.razorpay.com/pl_TrgT9LUtmZLFtU/view",
        flashPrice: "₹1,990",
        flashUrl:
          "https://pages.razorpay.com/pl_TspnaK0HgnttUb/view?plan_human_coach=Human%20Coach%20Plan",
      },
    },
  },
  // Fri 30 Oct extra Master Class (Sumit, 30 Oct): same Group + Personalized
  // offer as B156 — Group joins B157 (22 Nov). Open now, closes at midnight
  // on Friday 30 Oct (IST).
  {
    opensAt: Date.parse("2026-10-30T00:00:00+05:30"),
    closesAt: Date.parse("2026-10-31T00:00:00+05:30"),
  },
  // Sun 22 Nov Master Class + B157 starting session (Sumit, 22 Nov morning):
  // same ladder as 15 / 18 Nov on the day — 15-min flash ₹990 / ₹1,990, then
  // ₹1,290 / ₹2,290 until midnight. Listed before the 20–23 Nov window so it
  // wins on 22 Nov (offerPlansAt takes the first match).
  {
    opensAt: Date.parse("2026-11-22T00:00:00+05:30"),
    closesAt: Date.parse("2026-11-23T00:00:00+05:30"),
    prices: {
      group: {
        earlyPrice: "₹1,290",
        earlyUrl: "https://pages.razorpay.com/pl_TrgT4iq2FuRZaa/view",
        flashPrice: "₹990",
        flashUrl: "https://pages.razorpay.com/pl_TyMfI09EM3qcvG/view",
      },
      personalized: {
        earlyPrice: "₹2,290",
        earlyUrl: "https://pages.razorpay.com/pl_TrgT9LUtmZLFtU/view",
        flashPrice: "₹1,990",
        flashUrl:
          "https://pages.razorpay.com/pl_TspnaK0HgnttUb/view?plan_human_coach=Human%20Coach%20Plan",
      },
    },
  },
  // 20–21 Nov: Master Class price ₹1,490 / ₹2,490 (OFFER_PLANS defaults).
  {
    opensAt: Date.parse("2026-11-20T00:00:00+05:30"),
    closesAt: Date.parse("2026-11-23T00:00:00+05:30"),
  },
];

export interface OfferPlan {
  id: "group" | "personalized";
  name: string;
  tagline: string;
  /** Master Class price — live within 24 h of each session (see isOfferLive). */
  earlyPrice: string;
  earlyUrl: string;
  /** 15-minute live flash price (started by Sumit's button) — see FLASH_OFFER. */
  flashPrice: string;
  flashUrl: string;
  /** Regular price — what the page shows afterwards. */
  regularPrice: string;
  regularUrl: string;
  startLabel: string;
  features: string[];
  bestFor: string[];
}

export const OFFER_PLANS: readonly OfferPlan[] = [
  {
    id: "group",
    name: "Group Plan",
    tagline: "You follow the plan with the batch",
    earlyPrice: "₹1,490",
    // Amount is set at the Razorpay end — this link was ₹790 on 16 Sep and
    // was re-priced to ₹1,490 for 18 Sep. Used ONLY by this page.
    earlyUrl: "https://rzp.io/rzp/29j50yv8",
    flashPrice: "₹1,290",
    // pl_TrgT4iq2FuRZaa — created 24 Oct for the live flash offer only.
    flashUrl: "https://pages.razorpay.com/pl_TrgT4iq2FuRZaa/view",
    regularPrice: "₹1,990",
    // SHARED with UpgradeModal / ScrollPopupModal on the challenge page.
    // Re-pricing this link changes what those popups charge too.
    regularUrl: "https://pages.razorpay.com/pl_QHMrm9qAqyqcdA/view",
    startLabel: `Batch starts ${BATCH_START_SHORT}`,
    features: [
      "The full 21 day diet plan — 5 options for every meal",
      "Your intermittent fasting windows and fasting days",
      "Live yoga classes twice a day, Monday to Friday",
      "Daily guidance in the batch WhatsApp group",
      "The live leaderboard and the Weight Loss Champ contest",
      "Every class recorded, so one busy day costs you nothing",
    ],
    bestFor: [
      "You are generally healthy",
      `You can start with the batch on ${BATCH_START_SHORT}`,
      "You are happy following a set plan",
      "Budget matters right now",
    ],
  },
  {
    id: "personalized",
    name: "Personalized Plan",
    tagline: "A dietitian builds it around you",
    earlyPrice: "₹2,490",
    earlyUrl: "https://rzp.io/rzp/2EBxuXvN",
    flashPrice: "₹2,290",
    // pl_TrgT9LUtmZLFtU — created 24 Oct for the live flash offer only.
    flashUrl: "https://pages.razorpay.com/pl_TrgT9LUtmZLFtU/view",
    regularPrice: "₹2,990",
    regularUrl: "https://pages.razorpay.com/pl_QHMy1AvL4XDeqQ/view",
    startLabel: "You can start today",
    features: [
      "Everything in the Group Plan",
      "A diet plan built around your body, routine and food habits",
      "Your own dedicated dietitian, not group guidance",
      "Thyroid, PCOS, sugar or BP planned around — not worked around",
      "Direct WhatsApp access to your dietitian",
      "Your plan adjusted as your body responds",
    ],
    bestFor: [
      "You are managing thyroid, PCOS, sugar or BP",
      "You want to start today, not wait for the batch",
      "You have tried before and stalled",
      "You want someone accountable to you",
    ],
  },
] as const;

/**
 * Live flash offer (Sumit, 24 Oct): when Sumit presses Start on his control
 * page, the flash prices show for 15 minutes on /join, then the page goes back
 * to the Master Class prices above. State: Supabase row campaign_flash_offers
 * id "b156" (read through the public view campaign_flash_offer_status).
 * Only honoured while isOfferLive() is true.
 */
export const FLASH_OFFER = { id: "b156", minutes: 15 } as const;

/** The offer plans with any price overrides of the window open at `now`. */
export function offerPlansAt(now: number = Date.now()): OfferPlan[] {
  const w = OFFER_FIXED_WINDOWS.find((x) => now >= x.opensAt && now < x.closesAt);
  return OFFER_PLANS.map((p) => ({ ...p, ...(w?.prices?.[p.id] ?? {}) }));
}

/**
 * Dietitian onboarding (Nov 2026): every Personalized payment carries the plan field `plan_human_coach`, so the
 * Svastha app knows a personal dietitian was bought (never guessed from the amount: Rs 1,290 / 1,990 are also Group
 * prices) and sends the buyer the "Set up your plan" link. The Razorpay page must have a field with the key
 * `plan_human_coach` for Razorpay to keep it; full pages.razorpay.com links only (rzp.io short links drop the query).
 */
export const PERSONALIZED_PLAN_FIELD = "plan_human_coach";
export const PERSONALIZED_PLAN_VALUE = "Human Coach Plan";

export function offerCheckoutUrl(plan: Pick<OfferPlan, "id">, url: string): string {
  if (plan.id !== "personalized" || !url.includes("pages.razorpay.com") || url.includes(`${PERSONALIZED_PLAN_FIELD}=`)) return url;
  // encodeURIComponent (%20), not URLSearchParams (+): Razorpay shows "+" literally.
  return `${url}${url.includes("?") ? "&" : "?"}${PERSONALIZED_PLAN_FIELD}=${encodeURIComponent(PERSONALIZED_PLAN_VALUE)}`;
}

/** True while Master Class pricing is live — within 24 h of any session's start. */
export function isOfferLive(now: number = Date.now()): boolean {
  // Only the fixed window counts (27 Oct): extra Master Classes such as 30 Oct
  // must NOT switch /join to the Master Class price on their own.
  return OFFER_FIXED_WINDOWS.some((w) => now >= w.opensAt && now < w.closesAt);
}

// ─── "Start now" Personalized offer on the Master Class page ────────────────
/**
 * Sumit, 15 Nov: visitors who don't want to wait for (or sit through) the live
 * class can start the Personalized 21-day plan straight away. A section on
 * /masterclass shows ₹2,490 (regular ₹2,990); once per visitor, a popup at 60%
 * scroll offers ₹500 off → ₹1,990 — the same as the live flash price, so nobody
 * gets a better deal than the live room.
 *
 * The ₹1,990 page is the Human Coach page: its plan_human_coach field keeps the
 * Automator and the app's payment rules from treating ₹1,990 as a Group sale.
 */
export const PERSONALIZED_START_NOW = {
  regularPrice: "₹2,990",
  price: "₹2,490",
  priceNumeric: 2490,
  // pl_TciWVzv0619TOd — ₹2,490 Personalized (redirects to the Personalized confirmation).
  url: "https://pages.razorpay.com/pl_TciWVzv0619TOd/view?plan_human_coach=Human%20Coach%20Plan",
  popupPrice: "₹1,990",
  popupPriceNumeric: 1990,
  popupDiscount: "₹500 off",
  popupUrl:
    "https://pages.razorpay.com/pl_TspnaK0HgnttUb/view?plan_human_coach=Human%20Coach%20Plan",
  /** Fraction of the page scrolled before the popup shows (once per visitor). */
  popupAtScroll: 0.6,
} as const;

/**
 * "Start right away" (Sumit, 22 Dec 2026): 1 week with a dietitian, ₹399, offered next to
 * the ₹49 seat inside Register. Mini joins later. `url` stays empty until the ₹399 Razorpay
 * page exists: while it is empty the live site opens the ₹49 form directly, as before.
 * The page must have a field labelled exactly `plan_1w_dietitian`: the app uses that key to
 * open the 1-week plan and send the "book your dietitian call" link.
 */
export const START_WEEK: { price: string; priceNumeric: number; url: string } = {
  price: "₹399",
  priceNumeric: 399,
  url: "https://pages.razorpay.com/pl_UF2xoTbZGzHUt4/view",
};

/**
 * "Start now" with Mini, the AI coach: 1 week in Sumit's Community. On the public page since 30 Dec 2026 (Sumit: only the pop-up changes).
 * Undo: `url: ""` = /masterclass goes back to the two choices (₹49 seat, ₹399 dietitian week). The Razorpay page has the required field plan_1w_community.
 */
export const AI_WEEK: { price: string; priceNumeric: number; url: string } = {
  price: "₹199",
  priceNumeric: 199,
  url: "https://pages.razorpay.com/pl_UHkyEWB6ZFWse2/view",
};

/**
 * Hidden test page (Sumit, 29 Dec 2026): his test person goes the whole way without money. /mini-week-test = the workshop page with
 * Mini as a choice; the payment is Razorpay's TEST window on the page itself (a test payment PAGE does not send people back:
 * Razorpay's return service answers 400 for test payments, checked 29 Dec), then /mini-week-test/start. There the app is
 * told (edge function mini-week-test, svastha-app supabase/mini-week mwt1): it writes a pretend payment, only for the test person's
 * number. On this path nothing goes to Meta or the CRM. Not linked anywhere. Remove when the test is over.
 */
export const MINI_TEST_PATH = "/mini-week-test";
export const MINI_TEST = typeof window !== "undefined" && window.location.pathname.toLowerCase().startsWith(MINI_TEST_PATH);
/** Razorpay TEST key: public by design (it stands in every test checkout), takes no money. */
export const MINI_TEST_KEY = "rzp_test_RfW64MuOsWSpH7";

export const SHOW_COACH_CHOICE = AI_WEEK.url !== "" || MINI_TEST || import.meta.env.DEV;

/** What the page after payment knows about the buyer (name + last 4 digits), this browser tab only. */
export const MINI_WEEK_KEY = "svastha_mini_week";

/** Mini's own number: phone calls and WhatsApp (same as CommunityConfirmation and the app's miniStart.ts). */
export const MINI = {
  number: "+91 80 3144 9144",
  tel: "tel:+918031449144",
  whatsapp: `https://wa.me/918031449144?text=${encodeURIComponent("Hi Mini, I just joined. Let's start!")}`,
} as const;

/** Off switch for the two-choice screen. In local preview it always shows. */
export const SHOW_START_CHOICE = START_WEEK.url !== "" || import.meta.env.DEV;

/** Remembered on click so the Personalized confirmation page reports the real amount to Meta. */
export const PERSONALIZED_VALUE_KEY = "svastha_pers_value";

// ─── Lead capture to the SVASTHA CRM (Sumit, 15 Nov 2026) ─────────────────────
/**
 * Automator workflow "Capture Lead from Nav Fit Challenge": it is a generic
 * lead hook (lead sheet + SVASTHA CRM) that passes our `source` through, so the
 * Master Class page reuses it instead of a new secret-bearing workflow.
 * Body: { name, phone (10 digits), email, source, goal (= CRM details),
 *         submitted_date (= CRM call date), submitted_time (= CRM call time) }.
 */
export const CRM_LEAD_WEBHOOK_URL =
  "https://svastha-automator-webhook-production.up.railway.app/api/webhooks/brb2NTzvcw-fnhlDIDmcMB";

export const LEAD_SOURCES = {
  startNow: "masterclass-start-now",
  startWeek: "masterclass-start-week-399",
  aiWeek: "masterclass-start-week-ai-199",
  consultation: "masterclass-free-consultation",
} as const;

/** "Book a free consultation call" — shown once, after reaching the bottom and scrolling back up. */
export const FREE_CONSULTATION = {
  /** Fraction of the page that counts as "reached the bottom". */
  bottomAt: 0.93,
  /** How far back up (px) before the offer appears. */
  scrollUpPx: 900,
  durationLabel: "15-minute",
  slots: ["10:00 AM", "12:00 PM", "2:00 PM", "4:00 PM", "6:00 PM", "8:00 PM"],
} as const;
