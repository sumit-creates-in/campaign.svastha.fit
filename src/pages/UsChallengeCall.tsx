import { useEffect, useMemo, useRef, useState } from "react";
import ReactCountryFlag from "react-country-flag";
import { useMeta } from "@/hooks/useMeta";
import { US_LEAD_WEBHOOK_URL, PHONE_COUNTRIES, isUsTestMode } from "@/config/usMasterclass";
import { META_PIXEL_ID, saveMetaUserData } from "@/lib/metaUserData";
import { AanchalTestimonialSection, MeetYourMentorSection } from "@/components/challenge";
import sumitImage from "@/assets/sumit sharma.png";

/**
 * US lead page: book a 15-minute call about the Personalized 21-Day Plan
 * (Sumit, 5 Dec 2026). Plan doc: claude/us-21day-leadgen-plan.md.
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
    q: "Is the 21-Day plan free?",
    a: `No. The Personalized 21-Day Plan is a paid program, from ${PRICE_FROM}. Your coach builds it around you, so we first have a short call to understand your goal, routine and food.`,
  },
  {
    q: "Do I pay anything for the call?",
    a: "No, there's no charge for the 15-minute call. It's there to see if the plan fits you. If it does, we share the plan and price on the call and you decide. No pressure.",
  },
  {
    q: "Do I have to stop eating roti, rice or dal?",
    a: "No. Your plan is built on the Indian food you already cook at home, with the right portions and a simple eating window that fits a US workday.",
  },
  {
    q: "I'm vegetarian. Is that OK?",
    a: "Yes. Most of our members are vegetarian. Eggs, chicken or fish can be added if you eat them.",
  },
  {
    q: "I have thyroid, PCOS or diabetes. Can I join?",
    a: "Tell us on the call. Your coach plans around it. Keep taking the medicines your doctor prescribed and check with your doctor before changing your diet.",
  },
  {
    q: "Who will call me, and how?",
    a: "Samiksha from Sumit Sharma's team calls you on WhatsApp in the time window you pick. Times are shown in your own time zone.",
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

  const Cta = ({ where, light = false }: { where: string; light?: boolean }) => (
    <div className="flex flex-col items-center gap-2">
      <button
        onClick={() => openForm(where)}
        className={`rounded-full px-8 py-4 text-lg font-bold shadow-lg transition hover:scale-[1.02] ${
          light ? "bg-white text-orange-700" : "bg-orange-600 text-white hover:bg-orange-700"
        }`}
      >
        Book my 15-minute call
      </button>
      <p className={`text-sm ${light ? "text-orange-50" : "text-gray-600"}`}>No charge for the call · Paid plans from {PRICE_FROM}</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-white pb-20 text-gray-900 md:pb-0">
      {testMode && (
        <div className="bg-yellow-300 px-4 py-2 text-center text-sm font-bold text-yellow-900">TEST MODE — leads are marked [TEST], no Meta Pixel events</div>
      )}

      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-orange-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <img src={sumitImage} alt="Sumit Sharma" className="h-9 w-9 rounded-full object-cover object-top" />
            <span className="text-lg font-extrabold text-gray-900">Sumit Sharma</span>
            <span className="ml-1 hidden items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-700 sm:inline-flex">
              <ReactCountryFlag countryCode="US" svg style={{ width: "1em", height: "1em" }} /> 21-Day Challenge
            </span>
          </div>
          <button onClick={() => openForm("topbar")} className="rounded-full bg-orange-600 px-4 py-2 text-sm font-bold text-white hover:bg-orange-700">
            Book a call
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-br from-orange-50 via-amber-50 to-white px-4 pb-14 pt-10 md:pt-16">
        <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-2">
          <div className="text-center md:text-left">
            <span className="inline-flex items-center gap-2 rounded-full bg-orange-600 px-4 py-1 text-sm font-bold uppercase tracking-wider text-white">
              <ReactCountryFlag countryCode="US" svg style={{ width: "1em", height: "1em" }} /> For Indian women in the USA
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight md:text-5xl">
              Lose weight eating the <span className="text-orange-600">Indian food you grew up with</span>
            </h1>
            <p className="mt-5 text-lg text-gray-700">
              Sumit Sharma's <b>Personalized 21-Day Plan</b>: built around your home food, your US routine and a simple eating window, with your own coach on WhatsApp every day.
            </p>
            <ul className="mx-auto mt-5 max-w-md space-y-2 text-left text-gray-800 md:mx-0">
              <li>✅ Dal, roti, rice and sabzi stay on your plate</li>
              <li>✅ No gym, no salads-only diet, no special powders</li>
              <li>✅ Fits long US workdays and family cooking</li>
              <li>✅ Your own coach, one-on-one, on WhatsApp</li>
            </ul>
            <div className="mx-auto mt-6 max-w-md rounded-2xl border-2 border-orange-200 bg-white p-4 text-left text-sm text-gray-800 md:mx-0">
              <p className="font-bold text-gray-900">💡 How it works</p>
              <p className="mt-1">
                This is a <b>paid, personalized program — plans from {PRICE_FROM}</b>. First, book a 15-minute call with Sumit's team (no charge) so we can see if the plan fits you.
              </p>
            </div>
            <div className="mt-8 md:flex md:justify-start">
              <Cta where="hero" />
            </div>
          </div>
          {/* English intro video of the 21 Day Challenge (Sumit, 5 Dec: replaces the kitchen picture). */}
          <div className="w-full">
            <div className="relative w-full overflow-hidden rounded-2xl border-4 border-orange-100 shadow-2xl" style={{ paddingBottom: "56.25%" }}>
              <iframe
                className="absolute left-0 top-0 h-full w-full"
                src="https://www.youtube.com/embed/0NBiGEJodyc?rel=0"
                title="21-Day Challenge with Sumit Sharma (English)"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <p className="mt-3 text-center text-sm text-gray-600">▶ Watch: how the 21-Day Challenge works (English)</p>
          </div>
        </div>
      </section>

      {/* Sound familiar */}
      <section className="px-4 py-14">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-center text-3xl font-extrabold md:text-4xl">Does this sound like you?</h2>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {[
              ["🍛", "You cook Indian food for the family", "and every diet you find online tells you to give it up."],
              ["💼", "Long workdays, school runs, no time", "so the gym and meal prep never last more than a week."],
              ["⚖️", "The weight crept up after 35 or 40", "and what worked in your 20s doesn't work any more."],
              ["🔁", "You've tried keto, salads, apps", "lost a little, then it all came back."],
            ].map(([icon, title, text]) => (
              <div key={title} className="flex gap-4 rounded-2xl border border-orange-100 bg-orange-50/50 p-5">
                <div className="text-3xl">{icon}</div>
                <p className="text-gray-800">
                  <span className="font-bold">{title}</span> {text}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-8 text-center text-lg font-semibold text-gray-800">You don't need a new cuisine. You need a plan made for your food and your day.</p>
        </div>
      </section>

      {/* What you get */}
      <section className="bg-amber-50/60 px-4 py-14">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-3xl font-extrabold md:text-4xl">What's in your Personalized 21-Day Plan</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-gray-700">Paid plans from {PRICE_FROM}. Your coach starts your plan within 24 hours of joining.</p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["👩‍💼", "Your own coach", "One person who knows your goal, your health and your routine, and checks in with you on WhatsApp."],
              ["🍲", "A plan on your home food", "Built from the Indian meals you already cook, with portions that work."],
              ["⏰", "An eating window for a US day", "Sumit's simple intermittent-fasting method, set around your work and family schedule."],
              ["📲", "Daily support for 21 days", "Send your meals, ask questions, adjust the plan as you go."],
            ].map(([icon, title, text]) => (
              <div key={title} className="rounded-2xl bg-white p-6 text-center shadow-sm">
                <div className="text-4xl">{icon}</div>
                <h3 className="mt-3 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-gray-700">{text}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 flex justify-center">
            <Cta where="what-you-get" />
          </div>
        </div>
      </section>

      {/* Member stories (US) */}
      <AanchalTestimonialSection
        clean
        heading={
          <>
            Shwetha from <ReactCountryFlag countryCode="US" svg style={{ width: "0.9em", height: "0.9em" }} /> USA shares her journey
          </>
        }
        subHeading="A Svastha member living in the US"
        videoUrl="https://www.youtube.com/embed/E2wElxslK5E"
        title="Member story - Shwetha (USA)"
      />
      <AanchalTestimonialSection
        clean
        heading={
          <>
            Kavitha, Saritha &amp; Veena from <ReactCountryFlag countryCode="US" svg style={{ width: "0.9em", height: "0.9em" }} /> USA
          </>
        }
        subHeading="In their own words"
        videoUrl="https://www.youtube.com/embed/o-H24IM-emE"
        title="Member stories - USA"
      />

      {/* 3 steps */}
      <section className="bg-orange-50 px-4 py-14">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-center text-3xl font-extrabold md:text-4xl">3 simple steps</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              ["1", "Book your call", "Answer 4 quick questions and pick a time. It takes a minute."],
              ["2", "15-minute WhatsApp call", "Samiksha from Sumit's team understands your goal, food and routine, and tells you honestly if the plan fits you. No charge for the call."],
              ["3", "Start within 24 hours", `If you decide to join (plans from ${PRICE_FROM}), your coach starts your personalized plan within 24 hours.`],
            ].map(([n, title, text]) => (
              <div key={n} className="rounded-2xl bg-white p-6 text-center shadow-sm">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-orange-600 text-xl font-extrabold text-white">{n}</div>
                <h3 className="mt-4 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-gray-700">{text}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 flex justify-center">
            <Cta where="steps" />
          </div>
        </div>
      </section>

      <MeetYourMentorSection clean scrollToRegistration={() => openForm("mentor")} registerButtonText="Book my 15-minute call" />

      {/* FAQ */}
      <section className="bg-gray-50 px-4 py-14">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-center text-3xl font-extrabold md:text-4xl">Questions</h2>
          <div className="mt-8 space-y-3">
            {FAQS.map((f) => (
              <details key={f.q} className="group rounded-xl bg-white p-5 shadow-sm">
                <summary className="cursor-pointer list-none text-lg font-semibold">
                  {f.q} <span className="float-right text-orange-600 group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-gray-700">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-orange-700 px-4 py-14 text-center text-white">
        <h2 className="text-3xl font-extrabold md:text-4xl">Your food. Your routine. Your plan.</h2>
        <p className="mx-auto mt-3 max-w-xl text-orange-50">Book a 15-minute call with Sumit Sharma's team and find out if the Personalized 21-Day Plan fits you.</p>
        <div className="mt-8 flex justify-center">
          <Cta where="footer" light />
        </div>
        <p className="mx-auto mt-10 max-w-2xl text-xs text-orange-200">
          Sumit Sharma · SVASTHA. Results vary from person to person. This program does not replace medical advice; keep taking the medicines your doctor prescribed and consult your doctor before changing your diet.
        </p>
      </section>

      {/* Sticky mobile button */}
      {!open && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-orange-100 bg-white/95 p-3 md:hidden">
          <button onClick={() => openForm("sticky")} className="w-full rounded-full bg-orange-600 py-3 text-lg font-bold text-white">
            Book my 15-minute call
          </button>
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
                    <button onClick={() => goStep(step === CONTACT_STEP && !needsSlot ? QUESTIONS.length - 1 : step - 1)} className="text-sm font-semibold text-orange-700">
                      ← Back
                    </button>
                  ) : (
                    <span className="text-xs font-bold uppercase tracking-wider text-orange-700">Book your 15-minute call</span>
                  )}
                  <button onClick={() => setOpen(false)} className="text-2xl text-gray-400" aria-label="Close">
                    ×
                  </button>
                </div>
                <div className="mt-3 flex gap-1.5" aria-hidden>
                  {Array.from({ length: totalSteps }).map((_, i) => (
                    <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= shownStep ? "bg-orange-500" : "bg-orange-100"}`} />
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
                                  on ? "border-orange-500 bg-orange-50 text-orange-900" : "border-gray-200 bg-white hover:border-orange-300"
                                }`}
                              >
                                <span className="text-2xl">{o.icon}</span>
                                <span className="flex-1">{o.v}</span>
                                {q.multi && <span className={`text-lg ${on ? "text-orange-600" : "text-gray-300"}`}>{on ? "✓" : "○"}</span>}
                              </button>
                            );
                          })}
                        </div>
                        {q.multi && (
                          <button onClick={() => goStep(step + 1)} className="mt-5 w-full rounded-full bg-orange-600 py-4 text-lg font-bold text-white">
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
                              on ? "border-orange-500 bg-orange-50" : "border-gray-200 bg-white hover:border-orange-300"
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
                                      className={`flex w-full items-center gap-3 px-4 py-3 text-left text-base ${c.code === countryCode ? "bg-orange-50 font-semibold text-orange-900" : "hover:bg-gray-50"}`}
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
                        <div className="rounded-2xl bg-orange-50 p-4 text-sm text-orange-900">
                          <p className="font-bold">📞 Your call</p>
                          <p className="mt-1">
                            {slot.dayLabel} ({slotDate(slot)}), {timeRange(slot)} {tz}. About 15 minutes, on WhatsApp. No charge for the call; plans from {PRICE_FROM} if you decide to join.
                          </p>
                        </div>
                      )}
                      <button onClick={submit} disabled={sending} className="w-full rounded-full bg-orange-600 py-4 text-lg font-bold text-white disabled:opacity-60">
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
                    <div className="mt-4 rounded-2xl bg-orange-50 p-4 text-left text-sm text-orange-900">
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
                      className="mt-5 block w-full rounded-full border-2 border-orange-600 py-3 text-base font-bold text-orange-700"
                    >
                      📅 Add to my calendar
                    </a>
                    <p className="mt-3 text-sm text-gray-600">Please save our number when Samiksha messages you, so WhatsApp lets the call through.</p>
                  </>
                ) : (
                  <p className="mt-2 text-gray-700">We'll keep you posted about Sumit's live sessions for Indian women in the US.</p>
                )}
                <button onClick={() => setOpen(false)} className="mt-5 w-full rounded-full bg-orange-600 py-4 text-lg font-bold text-white">
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default UsChallengeCall;
