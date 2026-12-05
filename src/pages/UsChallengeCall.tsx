import { useEffect, useMemo, useRef, useState } from "react";
import ReactCountryFlag from "react-country-flag";
import { useMeta } from "@/hooks/useMeta";
import { US_LEAD_WEBHOOK_URL, PHONE_COUNTRIES, isUsTestMode } from "@/config/usMasterclass";
import { META_PIXEL_ID, saveMetaUserData } from "@/lib/metaUserData";
import { PhoneCall } from "lucide-react";
import { UltimateHero } from "@/components/challenge/UltimateHero";
import { SushilStorySection } from "@/components/challenge/SushilStorySection";
import { KirtiStorySection } from "@/components/challenge/KirtiStorySection";
import {
  AanchalTestimonialSection,
  BenefitsSection,
  FAQSection,
  HowItWorksSection,
  JyotiTestimonialSection,
  LeaderboardSection,
  MeetYourMentorSection,
  MoreMentorsSection,
  TransformationsSection,
  WhatYouGetSection,
  WhoIsThisForSection,
  YogaTeachersSection,
} from "@/components/challenge";

/**
 * US lead page: book a 15-minute call about the Personalized 21-Day Plan
 * (Sumit, 5 Dec 2026). Plan doc: claude/us-21day-leadgen-plan.md.
 * Design = /21-day-free-consultation (Sumit, 5 Dec 19:32): same hero (English intro video,
 * `UltimateHero consult us`), US member stories on top, then every section of that page.
 *
 * - For Indian women in the USA who want to lose weight. Brand: Sumit Sharma.
 * - The call costs nothing; the plan is PAID ("from $49") and the page says so
 *   clearly, so nobody books thinking it is a free weight-loss plan (Sumit).
 * - Never the word "free" for the call or the plan; no kg with a time frame.
 * - Qualifying questions score the lead: hot / warm / cold. Cold leads (only
 *   want free tips) do not book a call. Meta "Lead" fires only for hot + warm,
 *   so Meta learns from people who are ready to pay.
 * - Lead → Automator "Capture Lead from MasterClass USA" (plan us_21day_call)
 *   → CRM (Samiksha). Samiksha calls on WhatsApp in the slot they picked.
 * - ?test=1: payload marked test, no Pixel events.
 */

const COUNTRIES = PHONE_COUNTRIES.filter((c) => c.code !== "+91").map((c) => ({
  ...c,
  iso: ({ "+1": "us", "+44": "gb", "+971": "ae", "+61": "au" } as Record<string, string>)[c.code] ?? "us",
}));

const PRICE_FROM = "$49";

function trackPixel(event: string, data: Record<string, unknown>, eventID?: string, custom = false) {
  if (isUsTestMode()) return;
  try {
    const fbq = (window as unknown as { fbq?: (...a: unknown[]) => void }).fbq;
    if (typeof fbq !== "function") return;
    if (eventID) fbq(custom ? "trackCustom" : "track", event, data, { eventID });
    else fbq(custom ? "trackCustom" : "track", event, data);
  } catch {
    /* tracking never blocks the visitor */
  }
}

function utmParams(): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    const q = new URLSearchParams(window.location.search);
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"].forEach((k) => {
      const v = q.get(k);
      if (v) out[k] = v;
    });
  } catch {
    /* ignore */
  }
  return out;
}

// ─── Call slots ──────────────────────────────────────────────────────────────
// Samiksha calls 9 AM – 10 PM India time. The two US windows inside that:
// morning 8:30–11:30 AM Eastern and evening 10:30 PM–12 AM Eastern (7:30–9 PM Pacific).

/** Offset (ms) of a time zone from UTC at a given instant. */
function tzOffsetMs(at: number, timeZone: string): number {
  const p = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(at));
  const g = (t: string) => Number(p.find((x) => x.type === t)?.value ?? 0);
  return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour") % 24, g("minute"), g("second")) - at;
}

/** An Eastern wall-clock time as an absolute Date. */
function eastern(y: number, m: number, d: number, h: number, min: number): Date {
  const guess = Date.UTC(y, m, d, h, min);
  const off = tzOffsetMs(guess, "America/New_York");
  return new Date(guess - off);
}

type Slot = { id: string; dayLabel: string; window: "morning" | "evening"; start: Date; end: Date };

function buildSlots(now = new Date()): Slot[] {
  const out: Slot[] = [];
  for (let i = 0; i < 3; i++) {
    const base = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const y = base.getFullYear();
    const m = base.getMonth();
    const d = base.getDate();
    const dayLabel =
      i === 0 ? "Today" : i === 1 ? "Tomorrow" : base.toLocaleDateString("en-US", { weekday: "long" });
    const windows: [Slot["window"], Date, Date][] = [
      ["morning", eastern(y, m, d, 8, 30), eastern(y, m, d, 11, 30)],
      ["evening", eastern(y, m, d, 22, 30), eastern(y, m, d + 1, 0, 0)],
    ];
    for (const [w, start, end] of windows) {
      if (end.getTime() - now.getTime() < 45 * 60 * 1000) continue; // too late to book this one
      out.push({ id: `${i}-${w}`, dayLabel, window: w, start, end });
    }
  }
  return out;
}

function timeRange(s: Slot, timeZone?: string) {
  const f = (d: Date) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone });
  return `${f(s.start)} – ${f(s.end)}`;
}

function slotDate(s: Slot, timeZone?: string) {
  return s.start.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone });
}

function localTzName(): string {
  try {
    return new Intl.DateTimeFormat("en-US", { timeZoneName: "short" }).formatToParts(new Date()).find((p) => p.type === "timeZoneName")?.value ?? "";
  } catch {
    return "";
  }
}

function googleCalendarUrl(s: Slot): string {
  const z = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: "Call with Sumit Sharma's team (21-Day Challenge)",
    dates: `${z(s.start)}/${z(s.end)}`,
    details: "Samiksha from Sumit Sharma's team will call you on WhatsApp during this window. The call takes about 15 minutes.",
  });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

// ─── Questions ───────────────────────────────────────────────────────────────

type Question = { id: string; title: string; hint?: string; multi?: boolean; none?: string; options: { v: string; icon: string }[] };

const QUESTIONS: Question[] = [
  {
    id: "goal",
    title: "How much weight would you like to lose?",
    hint: "A rough idea is fine.",
    options: [
      { v: "Up to 5 kg (11 lbs)", icon: "🌱" },
      { v: "5–10 kg (11–22 lbs)", icon: "🌿" },
      { v: "10–20 kg (22–44 lbs)", icon: "🌳" },
      { v: "More than 20 kg (44+ lbs)", icon: "🏔️" },
    ],
  },
  {
    id: "start",
    title: "When would you like to start?",
    options: [
      { v: "This week", icon: "🚀" },
      { v: "In the next 2 weeks", icon: "📅" },
      { v: "Just exploring for now", icon: "👀" },
    ],
  },
  {
    id: "ready",
    title: `The Personalized 21-Day Plan is a paid program, from ${PRICE_FROM}. If it suits you, are you ready to join?`,
    hint: "The call itself costs nothing. We ask so we only call people the plan can really help.",
    options: [
      { v: "Yes, if it suits me", icon: "✅" },
      { v: "Maybe, I have a few questions first", icon: "💬" },
      { v: "No, I'm only looking for free tips", icon: "📖" },
    ],
  },
  {
    id: "health",
    title: "Anything your coach should know?",
    hint: "Optional and private. It helps your coach prepare for the call.",
    multi: true,
    none: "Nothing, I'm fine",
    options: [
      { v: "Thyroid", icon: "🌀" },
      { v: "PCOS / PCOD", icon: "🌸" },
      { v: "Diabetes or pre-diabetes", icon: "🩸" },
      { v: "Blood pressure", icon: "❤️" },
      { v: "Knee or back pain", icon: "🦴" },
      { v: "Nothing, I'm fine", icon: "👍" },
    ],
  },
];

type Score = "hot" | "warm" | "cold";
function scoreOf(a: Record<string, string[]>): Score {
  const start = a.start?.[0] ?? "";
  const ready = a.ready?.[0] ?? "";
  if (ready.startsWith("No")) return "cold";
  if (start.startsWith("Just exploring") && !ready.startsWith("Yes")) return "cold";
  if (ready.startsWith("Yes") && !start.startsWith("Just exploring")) return "hot";
  return "warm";
}

const FAQS = [
  {
    question: "Is the 21-Day plan free?",
    answer: `No. The Personalized 21-Day Plan is a paid program, from ${PRICE_FROM}. Your plan is built around you, so we first have a short call to understand your goal, routine and food.`,
  },
  {
    question: "Do I pay anything for the call?",
    answer: "No, there's no charge for the 15-minute call. It's there to see if the plan fits you. If it does, we share the plan and price on the call and you decide. No pressure.",
  },
  {
    question: "What will we talk about on the call?",
    answer: "Your goal, your daily routine in the US, what you cook and eat, any health condition and what you have tried before. Then we explain how the 21 days would work for you.",
  },
  {
    question: "Do I have to stop eating roti, rice or dal?",
    answer: "No. Your plan is built on the Indian food you already cook at home, with the right portions and a simple eating window that fits a US workday.",
  },
  {
    question: "I have thyroid, PCOS or diabetes. Can I join?",
    answer: "Tell us on the call. Many of our members have these conditions and the plan is adjusted for you. Keep taking the medicines your doctor prescribed and check with your doctor before changing your diet.",
  },
  {
    question: "I live in the US. How will the timings work?",
    answer: "The call is in the time window you pick, shown in your own time zone. Live sessions are recorded, so you can watch them whenever it suits you.",
  },
  {
    question: "Which language is the call in?",
    answer: "English or Hindi, whichever you prefer.",
  },
  {
    question: "Who should not join this program?",
    answer: "Pregnant women, people with serious medical conditions, or those under 18 should consult their doctor first. Tell us on the call and we will guide you.",
  },
];

const UsChallengeCall = () => {
  const testMode = useMemo(isUsTestMode, []);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [slotId, setSlotId] = useState("");
  const [name, setName] = useState("");
  const [countryCode, setCountryCode] = useState<string>(COUNTRIES[0].code);
  const [ccOpen, setCcOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [showSticky, setShowSticky] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowSticky(window.scrollY > 700);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const nameRef = useRef<HTMLInputElement>(null);
  const tz = useMemo(localTzName, []);
  const slots = useMemo(() => buildSlots(), [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useMeta({
    title: "Lose weight eating the Indian food you grew up with | 21-Day Challenge for Indian women in the USA",
    description:
      "Sumit Sharma's Personalized 21-Day Plan for Indian women in the USA: your home food, a simple eating window and your own coach on WhatsApp. Book a 15-minute call to see if it fits you.",
    ogTitle: "21-Day Challenge for Indian women in the USA",
    ogDescription: "A personalized plan built on the Indian food you grew up with. Book a 15-minute call.",
    ogImage: "https://campaign.svastha.fit/ads/us21-kitchen.jpg",
    twitterImage: "https://campaign.svastha.fit/ads/us21-kitchen.jpg",
  });

  const score = scoreOf(answers);
  const needsSlot = score !== "cold";
  // Steps: 0..3 questions, 4 = call time (skipped for cold), 5 = contact.
  const SLOT_STEP = QUESTIONS.length;
  const CONTACT_STEP = QUESTIONS.length + 1;
  const totalSteps = needsSlot ? CONTACT_STEP + 1 : CONTACT_STEP;
  const shownStep = !needsSlot && step === CONTACT_STEP ? CONTACT_STEP - 1 : step;
  const slot = slots.find((s) => s.id === slotId);

  const openForm = (where: string) => {
    trackPixel("CallFormOpen", { page: "us-21-day-call", where }, undefined, true);
    setOpen(true);
  };

  const goStep = (n: number) => {
    let next = n;
    if (next === SLOT_STEP && !needsSlot) next = step < SLOT_STEP ? CONTACT_STEP : SLOT_STEP - 1;
    setStep(next);
    trackPixel("CallFormStep", { page: "us-21-day-call", step: next + 1 }, undefined, true);
    if (next === CONTACT_STEP) window.setTimeout(() => nameRef.current?.focus(), 200);
  };

  const pick = (qid: string, value: string, multi: boolean, none?: string) => {
    const nextAnswers = (() => {
      const cur = answers[qid] ?? [];
      if (!multi) return { ...answers, [qid]: [value] };
      if (value === none) return { ...answers, [qid]: cur.includes(value) ? [] : [value] };
      const base = cur.filter((v) => v !== none);
      return { ...answers, [qid]: base.includes(value) ? base.filter((v) => v !== value) : [...base, value] };
    })();
    setAnswers(nextAnswers);
    if (!multi) window.setTimeout(() => setStep((s) => s + 1), 220);
  };

  const answerText = (qid: string) => (answers[qid] ?? []).join(", ") || "-";
  const country = COUNTRIES.find((c) => c.code === countryCode) ?? COUNTRIES[0];

  const submit = async () => {
    const cleanName = name.trim();
    const digits = phone.replace(/\D/g, "");
    const found: Record<string, string> = {};
    if (cleanName.length < 2) found.name = "Please enter your name";
    const expected: readonly number[] = country.digits;
    if (!digits) found.phone = "Please enter your WhatsApp number";
    else if (!expected.includes(digits.length)) found.phone = `${country.label} numbers have ${expected.join(" or ")} digits — you've entered ${digits.length}`;
    if (Object.keys(found).length) {
      setErrors(found);
      return;
    }
    setErrors({});
    setSending(true);

    const leadId = `us21-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const fullPhone = `${country.code}${digits}`;
    const now = new Date();
    const visitorTz = (() => {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone;
      } catch {
        return "";
      }
    })();
    const conditions = (answers.health ?? []).filter((v) => v !== "Nothing, I'm fine");
    const slotIst = slot
      ? `${slotDate(slot, "Asia/Kolkata")}, ${timeRange(slot, "Asia/Kolkata")} IST (their time: ${slotDate(slot)}, ${timeRange(slot)} ${tz})`
      : "no call (only wants free tips / exploring)";
    const label = score === "hot" ? "HOT" : score === "warm" ? "WARM" : "COLD";
    const summary = [
      `${label} · 21-DAY PERSONALIZED PLAN CALL (US, from ${PRICE_FROM})`,
      `Call: ${slotIst}`,
      `Wants to lose: ${answerText("goal")}`,
      `Start: ${answerText("start")}`,
      `Paid plan: ${answerText("ready")}`,
      `Health: ${conditions.join(", ") || "none"}`,
    ].join(" · ");

    const lead = {
      event: "us_21day_call_lead",
      plan: "us_21day_call",
      score,
      summary: `${summary} / ${visitorTz}`,
      source: "us-21-day-call",
      test: testMode,
      lead_id: leadId,
      name: cleanName,
      email: "",
      phone: fullPhone,
      country_code: country.code,
      phone_local: digits,
      goal: summary,
      conditions,
      weight_goal: answerText("goal"),
      start_when: answerText("start"),
      ready_to_pay: answerText("ready"),
      call_window: slot ? slot.window : "",
      call_start_utc: slot ? slot.start.toISOString() : "",
      call_end_utc: slot ? slot.end.toISOString() : "",
      call_ist: slot ? `${slotDate(slot, "Asia/Kolkata")}, ${timeRange(slot, "Asia/Kolkata")} IST` : "",
      // Same formats as submitted_date / submitted_time, so the CRM shows the call day and start time (IST).
      call_date_ist: slot ? slot.start.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }) : "",
      call_time_ist: slot ? slot.start.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }) : "",
      price_tier: "call",
      amount: 0,
      currency: "USD",
      paid: false,
      submitted_date: now.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }),
      submitted_time: now.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }),
      submitted_at: now.toISOString(),
      visitor_timezone: visitorTz,
      page_url: window.location.href,
      ...utmParams(),
    };

    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 5000);
      await fetch(US_LEAD_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(lead),
        signal: ctrl.signal,
        keepalive: true,
      }).catch(() => null);
      clearTimeout(timer);
    } catch {
      /* the lead must never block the visitor */
    }

    if (!testMode) {
      saveMetaUserData({ name: cleanName, phone: fullPhone });
      try {
        const fbq = (window as unknown as { fbq?: (...a: unknown[]) => void }).fbq;
        if (typeof fbq === "function") {
          const am: Record<string, string> = { country: "us", ph: fullPhone.replace(/\D/g, "") };
          const fn = cleanName.split(/\s+/)[0]?.toLowerCase();
          if (fn) am.fn = fn;
          fbq("init", META_PIXEL_ID, am);
        }
      } catch {
        /* ignore */
      }
    }
    trackPixel("CallFormSubmit", { page: "us-21-day-call", score }, `${leadId}-s`, true);
    if (score !== "cold") {
      // Only people open to the paid plan count as a Lead, so Meta learns from them.
      trackPixel("Lead", { content_name: "us_21day_call", lead_quality: score, value: 0, currency: "USD" }, leadId);
      trackPixel("Schedule", { content_name: "us_21day_call" }, `${leadId}-c`);
    }
    setSending(false);
    setDone(true);
  };

  const BOOK = "Book Consultation Call";
  const NOTE = `English or Hindi · paid plans from ${PRICE_FROM}`;
  const callSteps = [
    { n: "1", t: "Tell us about you", d: "Your goal, your US routine, what you cook and any health condition." },
    { n: "2", t: "Know if the plan suits you", d: "How the 21 days would work for you: your home food, an eating window for a US day, your own coach." },
    { n: "3", t: "Decide in your own time", d: `If it fits, the Personalized 21-Day Plan is from ${PRICE_FROM}. No pressure.` },
  ];
  const UsFlag = () => <ReactCountryFlag countryCode="US" svg style={{ width: "0.9em", height: "0.9em" }} />;

  return (
    <>
      {testMode && (
        <div className="bg-yellow-300 px-4 py-2 text-center text-sm font-bold text-yellow-900">TEST MODE — leads are marked [TEST], no Meta Pixel events</div>
      )}
      <div className="ultimate-challenge-page min-h-screen overflow-x-hidden bg-white pb-20">
        {/* Same top as /21-day-free-consultation, with the English intro video (Sumit, 5 Dec) */}
        <UltimateHero consult us videoId="0NBiGEJodyc" onRegister={() => openForm("top")} />

        {/* US member stories first (Sumit, 5 Dec) */}
        <AanchalTestimonialSection
          clean
          eyebrow="Member story · USA"
          heading={
            <>
              Shwetha from <UsFlag /> USA shares her journey
            </>
          }
          subHeading="A Svastha member living in the US"
          videoUrl="https://www.youtube.com/embed/E2wElxslK5E"
          title="Member story - Shwetha (USA)"
        />
        <AanchalTestimonialSection
          clean
          eyebrow="Member stories · USA"
          heading={
            <>
              Kavitha, Saritha &amp; Veena from <UsFlag /> USA
            </>
          }
          subHeading="In their own words"
          videoUrl="https://www.youtube.com/embed/o-H24IM-emE"
          title="Member stories - USA"
        />

        <SushilStorySection page="us-21-day-call" ctaText={BOOK} onCta={() => openForm("sushil-video")} ctaNote={NOTE} />

        {/* What the call is */}
        <section className="bg-emerald-50/50 px-4 py-14">
          <div className="container mx-auto max-w-5xl">
            <p className="text-center text-xs font-bold uppercase tracking-wider text-emerald-700">Consultation call</p>
            <h2 className="mt-2 text-center text-2xl font-extrabold text-gray-900 md:text-3xl">A 15-minute call about the 21-Day Plan</h2>
            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
              {callSteps.map((s) => (
                <div key={s.n} className="rounded-2xl border-2 border-emerald-100 bg-white p-5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-base font-extrabold text-white">{s.n}</div>
                  <p className="mt-3 text-lg font-bold text-gray-900">{s.t}</p>
                  <p className="mt-1 text-sm text-gray-600">{s.d}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => openForm("what-happens")}
                className="no-heartbeat rounded-full bg-gradient-to-r from-green-600 to-lime-500 px-10 py-4 text-lg font-bold text-white shadow-xl hover:from-green-700 hover:to-lime-600"
              >
                {BOOK}
              </button>
              <p className="mt-2 text-xs text-gray-500">No charge for the call · {NOTE}</p>
            </div>
          </div>
        </section>

        <KirtiStorySection page="us-21-day-call" ctaText={BOOK} onCta={() => openForm("kirti-video")} ctaNote={NOTE} />

        {/* Same sections as the 21 Day Challenge consultation page */}
        <LeaderboardSection clean />
        <JyotiTestimonialSection clean />
        <AanchalTestimonialSection clean heading="Aanchal lost 6.5 kg" subHeading="Watch her journey." />
        <HowItWorksSection clean />
        <WhatYouGetSection scrollToRegistration={() => openForm("what-you-get")} isInternational clean registerButtonText={BOOK} />
        <MeetYourMentorSection scrollToRegistration={() => openForm("mentor")} clean registerButtonText="Book a Call with Sumit's Team" />
        <MoreMentorsSection clean />
        <BenefitsSection clean />
        <TransformationsSection clean />
        <WhoIsThisForSection clean />
        <YogaTeachersSection clean />

        {/* Booking block at the bottom */}
        <section className="bg-gradient-to-b from-white to-emerald-50 px-4 py-14">
          <div className="container mx-auto max-w-xl text-center">
            <PhoneCall className="mx-auto h-10 w-10 text-emerald-600" />
            <h2 className="mt-3 text-2xl font-extrabold text-gray-900 md:text-3xl">Talk to us before you join</h2>
            <p className="mt-2 text-sm text-gray-600">
              Book your 15-minute call (no charge). The Personalized 21-Day Plan itself is a paid program, from {PRICE_FROM}: we explain it on the call and you decide.
            </p>
            <button
              type="button"
              onClick={() => openForm("bottom")}
              className="no-heartbeat mt-6 w-full rounded-full bg-gradient-to-r from-green-600 to-lime-500 py-4 text-lg font-extrabold text-white shadow-xl hover:from-green-700 hover:to-lime-600"
            >
              {BOOK}
            </button>
          </div>
        </section>

        <FAQSection clean faqs={FAQS} />

        <p className="px-6 pb-6 text-center text-[11px] text-gray-400">
          Results vary from person to person. SVASTHA programmes do not replace medical advice — keep taking the medicines your doctor has prescribed.
        </p>
      </div>

      {/* Sticky bar */}
      {showSticky && !open && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 px-4 py-3 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] backdrop-blur">
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <div className="hidden flex-1 sm:block">
              <p className="text-sm font-bold text-gray-900">21-Day Challenge for Indian women in the USA</p>
              <p className="text-xs text-gray-500">15-minute call · no charge · plans from {PRICE_FROM}</p>
            </div>
            <button
              type="button"
              onClick={() => openForm("sticky bar")}
              className="no-heartbeat flex-1 rounded-full bg-gradient-to-r from-green-600 to-lime-500 py-3 text-base font-extrabold text-white shadow-lg sm:flex-none sm:px-8"
            >
              {BOOK}
            </button>
          </div>
        </div>
      )}

      {/* Form */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={() => !sending && setOpen(false)}>
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-6 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            {!done ? (
              <>
                <div className="flex items-center justify-between">
                  {step > 0 ? (
                    <button onClick={() => goStep(step === CONTACT_STEP && !needsSlot ? QUESTIONS.length - 1 : step - 1)} className="text-sm font-semibold text-emerald-700">
                      ← Back
                    </button>
                  ) : (
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Book your 15-minute call</span>
                  )}
                  <button onClick={() => setOpen(false)} className="text-2xl text-gray-400" aria-label="Close">
                    ×
                  </button>
                </div>
                <div className="mt-3 flex gap-1.5" aria-hidden>
                  {Array.from({ length: totalSteps }).map((_, i) => (
                    <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= shownStep ? "bg-emerald-600" : "bg-emerald-100"}`} />
                  ))}
                </div>

                {step < QUESTIONS.length &&
                  (() => {
                    const q = QUESTIONS[step];
                    const chosen = answers[q.id] ?? [];
                    return (
                      <div className="mt-5">
                        <p className="text-xs font-semibold text-gray-500">
                          Question {step + 1} of {QUESTIONS.length}
                        </p>
                        <h3 className="mt-1 text-xl font-extrabold leading-snug">{q.title}</h3>
                        {q.hint && <p className="mt-1 text-sm text-gray-600">{q.hint}</p>}
                        <div className={`mt-4 grid gap-2.5 ${q.options.length > 4 ? "grid-cols-2" : "grid-cols-1"}`}>
                          {q.options.map((o) => {
                            const on = chosen.includes(o.v);
                            return (
                              <button
                                key={o.v}
                                onClick={() => pick(q.id, o.v, !!q.multi, q.none)}
                                className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-base font-semibold transition ${
                                  on ? "border-emerald-500 bg-emerald-50 text-emerald-900" : "border-gray-200 bg-white hover:border-emerald-300"
                                }`}
                              >
                                <span className="text-2xl">{o.icon}</span>
                                <span className="flex-1">{o.v}</span>
                                {q.multi && <span className={`text-lg ${on ? "text-emerald-600" : "text-gray-300"}`}>{on ? "✓" : "○"}</span>}
                              </button>
                            );
                          })}
                        </div>
                        {q.multi && (
                          <button onClick={() => goStep(step + 1)} className="mt-5 w-full rounded-full bg-emerald-600 py-4 text-lg font-bold text-white">
                            {chosen.length ? "Next →" : "Skip →"}
                          </button>
                        )}
                      </div>
                    );
                  })()}

                {step === SLOT_STEP && needsSlot && (
                  <div className="mt-5">
                    <p className="text-xs font-semibold text-gray-500">Almost done</p>
                    <h3 className="mt-1 text-xl font-extrabold leading-snug">When should we call you?</h3>
                    <p className="mt-1 text-sm text-gray-600">Times are in your time zone{tz ? ` (${tz})` : ""}. We call on WhatsApp sometime in the window you pick.</p>
                    <div className="mt-4 space-y-2.5">
                      {slots.map((s) => {
                        const on = s.id === slotId;
                        return (
                          <button
                            key={s.id}
                            onClick={() => {
                              setSlotId(s.id);
                              window.setTimeout(() => goStep(CONTACT_STEP), 220);
                            }}
                            className={`flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition ${
                              on ? "border-emerald-500 bg-emerald-50" : "border-gray-200 bg-white hover:border-emerald-300"
                            }`}
                          >
                            <span className="text-2xl">{s.window === "morning" ? "🌅" : "🌙"}</span>
                            <span className="flex-1">
                              <span className="block text-base font-bold">
                                {s.dayLabel}, {s.window === "morning" ? "morning" : "evening"}
                              </span>
                              <span className="block text-sm text-gray-600">
                                {slotDate(s)} · {timeRange(s)}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {step === CONTACT_STEP && (
                  <div className="mt-5">
                    <p className="text-xs font-semibold text-gray-500">Last step</p>
                    <h3 className="mt-1 text-xl font-extrabold leading-snug">
                      {needsSlot ? "Where should we call you?" : "Thank you for being honest!"}
                    </h3>
                    <p className="mt-1 text-sm text-gray-600">
                      {needsSlot
                        ? "Samiksha from Sumit's team will call this number on WhatsApp."
                        : "Our calls are for people who want to join the paid plan. Leave your number and we'll keep you posted about Sumit's live sessions for the US."}
                    </p>
                    <div className="mt-4 space-y-4">
                      <label className="block">
                        <span className="text-sm font-semibold">Your name</span>
                        <input
                          ref={nameRef}
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            if (errors.name) setErrors((x) => ({ ...x, name: "" }));
                          }}
                          className="mt-1 w-full rounded-xl border px-4 py-3 text-lg"
                          placeholder="Full name"
                          autoComplete="name"
                        />
                        {errors.name && <span className="text-sm text-red-600">{errors.name}</span>}
                      </label>
                      <div className="block">
                        <span className="text-sm font-semibold">Your WhatsApp number</span>
                        <div className="relative mt-1 flex gap-2">
                          <button
                            type="button"
                            onClick={() => setCcOpen((o) => !o)}
                            aria-haspopup="listbox"
                            aria-expanded={ccOpen}
                            aria-label={`Country code ${country.label} ${country.code}`}
                            className="flex shrink-0 items-center gap-2 rounded-xl border px-3 py-3 text-lg"
                          >
                            <img src={`/flags/${country.iso}.svg`} alt="" className="h-4 w-6 rounded-sm object-cover shadow-[0_0_0_1px_rgba(0,0,0,0.08)]" />
                            <span>{country.code}</span>
                            <span className="text-xs text-gray-500">▾</span>
                          </button>
                          {ccOpen && (
                            <>
                              <div className="fixed inset-0 z-10" onClick={() => setCcOpen(false)} />
                              <ul role="listbox" className="absolute left-0 top-full z-20 mt-1 w-64 overflow-hidden rounded-xl border bg-white py-1 shadow-lg">
                                {COUNTRIES.map((c) => (
                                  <li key={c.code}>
                                    <button
                                      type="button"
                                      role="option"
                                      aria-selected={c.code === countryCode}
                                      onClick={() => {
                                        setCountryCode(c.code);
                                        setCcOpen(false);
                                        if (errors.phone) setErrors((x) => ({ ...x, phone: "" }));
                                      }}
                                      className={`flex w-full items-center gap-3 px-4 py-3 text-left text-base ${c.code === countryCode ? "bg-emerald-50 font-semibold text-emerald-900" : "hover:bg-gray-50"}`}
                                    >
                                      <img src={`/flags/${c.iso}.svg`} alt="" className="h-4 w-6 rounded-sm object-cover shadow-[0_0_0_1px_rgba(0,0,0,0.08)]" />
                                      <span className="flex-1">{c.label}</span>
                                      <span className="text-gray-500">{c.code}</span>
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            </>
                          )}
                          <input
                            value={phone}
                            onChange={(e) => {
                              setPhone(e.target.value);
                              if (errors.phone) setErrors((x) => ({ ...x, phone: "" }));
                            }}
                            inputMode="tel"
                            autoComplete="tel-national"
                            className="w-full rounded-xl border px-4 py-3 text-lg"
                            placeholder="WhatsApp number"
                            aria-label="WhatsApp number"
                          />
                        </div>
                        {errors.phone && <span className="text-sm text-red-600">{errors.phone}</span>}
                      </div>
                      {needsSlot && slot && (
                        <div className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">
                          <p className="font-bold">📞 Your call</p>
                          <p className="mt-1">
                            {slot.dayLabel} ({slotDate(slot)}), {timeRange(slot)} {tz}. About 15 minutes, on WhatsApp. No charge for the call; plans from {PRICE_FROM} if you decide to join.
                          </p>
                        </div>
                      )}
                      <button onClick={submit} disabled={sending} className="w-full rounded-full bg-emerald-600 py-4 text-lg font-bold text-white disabled:opacity-60">
                        {sending ? "One moment…" : needsSlot ? "Book my call →" : "Send →"}
                      </button>
                      <p className="text-center text-xs text-gray-500">We'll never share your number.</p>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center">
                <div className="text-5xl">{needsSlot ? "📞" : "🙏"}</div>
                <h3 className="mt-2 text-2xl font-extrabold">Thank you, {name.trim().split(/\s+/)[0]}!</h3>
                {needsSlot && slot ? (
                  <>
                    <p className="mt-2 text-gray-700">Your call is booked.</p>
                    <div className="mt-4 rounded-2xl bg-emerald-50 p-4 text-left text-sm text-emerald-900">
                      <p>
                        <b>When:</b> {slot.dayLabel} ({slotDate(slot)}), {timeRange(slot)} {tz}
                      </p>
                      <p className="mt-1">
                        <b>Who:</b> Samiksha from Sumit Sharma's team, on WhatsApp ({countryCode} {phone.replace(/\D/g, "")})
                      </p>
                      <p className="mt-1">
                        <b>About:</b> your goal, food and routine, and whether the Personalized 21-Day Plan (from {PRICE_FROM}) fits you.
                      </p>
                    </div>
                    <a
                      href={googleCalendarUrl(slot)}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-5 block w-full rounded-full border-2 border-emerald-600 py-3 text-base font-bold text-emerald-700"
                    >
                      📅 Add to my calendar
                    </a>
                    <p className="mt-3 text-sm text-gray-600">Please save our number when Samiksha messages you, so WhatsApp lets the call through.</p>
                  </>
                ) : (
                  <p className="mt-2 text-gray-700">We'll keep you posted about Sumit's live sessions for Indian women in the US.</p>
                )}
                <button onClick={() => setOpen(false)} className="mt-5 w-full rounded-full bg-emerald-600 py-4 text-lg font-bold text-white">
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default UsChallengeCall;
