import { useEffect, useMemo, useRef, useState } from "react";
import { useMeta } from "@/hooks/useMeta";
import { US_LEAD_WEBHOOK_URL, PHONE_COUNTRIES } from "@/config/usMasterclass";

/** Countries offered on this US trial page (no India: Sumit 3 Dec). Flags are SVG files, because Windows shows flag emojis as letters. */
const TRIAL_COUNTRIES = PHONE_COUNTRIES.filter((c) => c.code !== "+91").map((c) => ({
  ...c,
  iso: ({ "+1": "us", "+44": "gb", "+971": "ae", "+61": "au" } as Record<string, string>)[c.code] ?? "us",
}));
import { META_PIXEL_ID, saveMetaUserData } from "@/lib/metaUserData";
import svasthaLogo from "@/assets/svastha.png";
import tanviImage from "@/assets/TanviPanvar.jpeg";
import karishmaImage from "@/assets/karishma Kaintura.jpeg";
import saumyaImage from "@/assets/Saumya.jpg";

/**
 * US Group Yoga — free 14-day trial for Indian Americans 40+ (Sumit, 3 Dec 2026).
 *
 * Exceptions Sumit approved for THIS campaign only: the word "free" is allowed
 * and the page/ads carry the SVASTHA brand. No prices on this page (Sumit, 3 Dec):
 * plans are explained after the trial, in the app and by the team.
 * No card: the visitor leaves name + mobile here (lead → automator sheet, Meta
 * Lead + StartTrial), then creates the app login with the same number (WhatsApp
 * OTP). The app grants the 14-day Group Yoga trial automatically on sign-up.
 *
 * Class times are stored in India time and shown in the visitor's own time zone,
 * so US daylight-saving changes are handled by the browser.
 */

const APP_SIGNUP_URL = "https://svastha.fit/auth/signup?redirect=%2Fclasses&utm_source=us-live-yoga";
/**
 * One-time hand-off so the visitor types name + number only once (Sumit, 3 Dec). When the app offers an
 * endpoint that turns { name, phone } into a short one-time code, put its address here: the page then opens
 * the app with ?pf=<code> and the app fills in the details and sends the WhatsApp code itself.
 * Never put the phone or name in the link (Meta Pixel and analytics read page addresses).
 */
const SIGNUP_HANDOFF_URL = "https://swcubveqtvjhqwawgcks.supabase.co/functions/v1/signup-handoff"; // live 3 Dec 2026 (app chat)

/** India-time slots (Mon–Fri in India). */
const SLOTS: { ist: string; teachers: string }[] = [
  { ist: "17:30", teachers: "Tanvi" },
  { ist: "18:30", teachers: "Karishma · Tanvi" },
  { ist: "19:30", teachers: "Saumya · Tanvi" },
  { ist: "06:30", teachers: "Saumya · Tanvi" },
  { ist: "07:30", teachers: "Tanvi" },
  { ist: "08:30", teachers: "Karishma" },
  { ist: "09:30", teachers: "Saumya" },
];

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** A Monday in India (7 Dec 2026) at the slot time, as an absolute instant. */
function slotInstant(ist: string, dayOffset = 0): Date {
  const [h, m] = ist.split(":").map(Number);
  const utcMs = Date.UTC(2026, 11, 7 + dayOffset, h, m) - (5 * 60 + 30) * 60 * 1000;
  return new Date(utcMs);
}

function fmt(d: Date, timeZone?: string) {
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone });
  const wd = d.toLocaleDateString("en-US", { weekday: "short", timeZone });
  return { time, wd };
}

/** Minutes after local midnight, to list classes from morning to night for the visitor. */
function localMinutes(ist: string): number {
  const d = slotInstant(ist);
  const parts = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "numeric", hour12: false }).formatToParts(d);
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return h * 60 + m;
}

function dayRange(ist: string, timeZone?: string) {
  const first = fmt(slotInstant(ist, 0), timeZone).wd; // India Monday
  const last = fmt(slotInstant(ist, 4), timeZone).wd; // India Friday
  return `${first}–${last}`;
}

function localTzName(): string {
  try {
    return (
      new Intl.DateTimeFormat("en-US", { timeZoneName: "short" })
        .formatToParts(new Date())
        .find((p) => p.type === "timeZoneName")?.value ?? ""
    );
  } catch {
    return "";
  }
}

function trackPixel(event: string, data: Record<string, unknown>, eventID?: string, custom = false) {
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

const Cta = ({ onClick, label = "Start my free 14 days", light = false }: { onClick: () => void; label?: string; light?: boolean }) => (
  <div className="flex flex-col items-center gap-2">
    <button
      onClick={onClick}
      className={`rounded-full px-8 py-4 text-lg font-bold shadow-lg transition hover:scale-[1.02] ${
        light ? "bg-white text-emerald-800" : "bg-emerald-700 text-white hover:bg-emerald-800"
      }`}
    >
      {label}
    </button>
    <p className={`text-sm ${light ? "text-emerald-50" : "text-gray-600"}`}>No card needed · Nothing to pay for 14 days</p>
  </div>
);

const TEACHERS = [
  {
    name: "Karishma",
    full: "Karishma Kaintura",
    line: "Hatha, breathwork & meditation · 6 years of teaching",
    image: karishmaImage,
    video: "/videos/karishma-intro.mp4",
    poster: "/videos/karishma-intro-poster.jpg",
  },
  {
    name: "Tanvi",
    full: "Tanvi Panvar",
    line: "Gentle & chair yoga · Dev Sanskriti Vishwavidyalaya · 5 years of teaching",
    image: tanviImage,
    video: "/videos/tanvi-intro.mp4",
    poster: "/videos/tanvi-intro-poster.jpg",
  },
  {
    name: "Saumya",
    full: "Saumya Gangwar",
    line: "Mobility, deep stretch & strength yoga",
    image: saumyaImage,
  },
];

type Question = { id: string; title: string; hint?: string; multi?: boolean; none?: string; options: { v: string; icon: string }[] };
const QUESTIONS: Question[] = [
  {
    id: "age",
    title: "First, which age group are you in?",
    hint: "So your teacher can pick the right pace for you.",
    options: [
      { v: "Under 40", icon: "🌱" },
      { v: "40-49", icon: "🌿" },
      { v: "50-59", icon: "🌳" },
      { v: "60+", icon: "🌺" },
    ],
  },
  {
    id: "experience",
    title: "Have you done yoga before?",
    hint: "Total beginners are very welcome. Most of our members started from zero.",
    options: [
      { v: "Never", icon: "🙋" },
      { v: "A little", icon: "🧘" },
      { v: "Regularly", icon: "💪" },
    ],
  },
  {
    id: "goals",
    title: "What would you love yoga to do for you?",
    hint: "Pick as many as you like.",
    multi: true,
    options: [
      { v: "Feel more flexible", icon: "🤸" },
      { v: "More energy", icon: "⚡" },
      { v: "Calmer mind, better sleep", icon: "😌" },
      { v: "Reach a healthy weight", icon: "⚖️" },
      { v: "Stronger body and balance", icon: "🦵" },
      { v: "Time just for me", icon: "☕" },
    ],
  },
  {
    id: "health",
    title: "Anything your teacher should keep in mind?",
    hint: "Optional. It stays private and helps us suggest gentle options for you.",
    multi: true,
    none: "Nothing, I'm fine",
    options: [
      { v: "Knee or joint pain", icon: "🦴" },
      { v: "Back or neck pain", icon: "🧍" },
      { v: "Blood pressure", icon: "❤️" },
      { v: "Diabetes", icon: "🩸" },
      { v: "Thyroid", icon: "🌀" },
      { v: "Nothing, I'm fine", icon: "👍" },
    ],
  },
  {
    id: "time",
    title: "Which class time suits you best?",
    hint: "You can join any class during your 14 days.",
    options: [
      { v: "Mornings (7-9 AM Eastern)", icon: "🌅" },
      { v: "Evenings (5-8 PM Pacific)", icon: "🌙" },
      { v: "Not sure yet", icon: "🤔" },
    ],
  },
];

const FAQS = [
  {
    q: "I have never done yoga. Is this for me?",
    a: "Yes. Most of our members in the US started as beginners in their 40s, 50s and 60s. Start with the gentle classes (Gentle Stretch, Restore & Relax, Yin, Mobility). The teacher can see you on Zoom and shows easier or chair options whenever you need them.",
  },
  {
    q: "Is it really free for 14 days?",
    a: "Yes. You don't enter a card. For 14 days you can join every live group class and watch the recordings. Nothing is charged automatically. Near the end of your trial, our team will share the options to continue, and you decide only if you love it.",
  },
  {
    q: "What times are the classes in the US?",
    a: "Monday to Friday, three morning classes (7, 8 and 9 AM Eastern) and four evening classes (5 to 8 PM Pacific, 8 to 11 PM Eastern). The table above shows every class in your own time zone.",
  },
  {
    q: "Do I need to switch on my camera?",
    a: "It's your choice. With the camera on, the teacher can correct your posture and greet you by name. You only need a mat, water and a phone, tablet or laptop with Zoom.",
  },
  {
    q: "Which language are the classes in?",
    a: "Hindi and English. Instructions are simple and slow enough for beginners.",
  },
  {
    q: "I have a health condition or joint pain. Can I join?",
    a: "Please check with your doctor before starting any exercise. In class, tell the teacher about it; she will show gentler options. Never push into pain.",
  },
  {
    q: "How do I join a class?",
    a: "After you sign up here, create your SVASTHA login with the same mobile number (you get a code on WhatsApp). Open Yoga Classes in the app or website and tap Join at class time.",
  },
];

const UsLiveYoga = () => {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [name, setName] = useState("");
  const [countryCode, setCountryCode] = useState<string>(TRIAL_COUNTRIES[0].code);
  const [ccOpen, setCcOpen] = useState(false);
  const [prefilled, setPrefilled] = useState(false);
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [step, setStep] = useState(0); // 0..QUESTIONS.length-1 = caring questions, QUESTIONS.length = name + number
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const nameRef = useRef<HTMLInputElement>(null);
  const tz = useMemo(localTzName, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useMeta({
    title: "Free 14-Day Live Yoga for 40+ — Indian Teachers, US Time | SVASTHA",
    description:
      "Beginner-friendly live yoga on Zoom with Indian teachers, in Hindi and English. Mornings 7–9 AM Eastern, evenings 5–8 PM Pacific. 14 days free, no card needed.",
    ogTitle: "Free 14-Day Live Yoga for 40+ — Indian Teachers, US Time",
    ogDescription: "Gentle, beginner-friendly live classes with a teacher who can see you. No card needed.",
    ogImage: "https://campaign.svastha.fit/videos/karishma-intro-poster.jpg",
    twitterImage: "https://campaign.svastha.fit/videos/karishma-intro-poster.jpg",
  });

  const openForm = (where: string) => {
    trackPixel("TrialClick", { page: "us-live-yoga", where }, undefined, true);
    setOpen(true);
  };

  const contactStep = QUESTIONS.length;
  const pick = (qid: string, value: string, multi: boolean, none?: string) => {
    setAnswers((prev) => {
      const cur = prev[qid] ?? [];
      if (!multi) return { ...prev, [qid]: [value] };
      if (value === none) return { ...prev, [qid]: cur.includes(value) ? [] : [value] };
      const base = cur.filter((v) => v !== none);
      return { ...prev, [qid]: base.includes(value) ? base.filter((v) => v !== value) : [...base, value] };
    });
    if (!multi) window.setTimeout(() => goStep(step + 1), 220);
  };
  const goStep = (n: number) => {
    setStep(n);
    trackPixel("TrialFormStep", { page: "us-live-yoga", step: n + 1 }, undefined, true);
    if (n === contactStep) window.setTimeout(() => nameRef.current?.focus(), 200);
  };
  const answerText = (qid: string) => (answers[qid] ?? []).join(", ") || "-";

  const country = TRIAL_COUNTRIES.find((c) => c.code === countryCode) ?? TRIAL_COUNTRIES[0];

  const submit = async () => {
    const cleanName = name.trim();
    const digits = phone.replace(/\D/g, "");
    const found: Record<string, string> = {};
    if (cleanName.length < 2) found.name = "Please enter your name";
    const expected: readonly number[] = country.digits;
    if (!digits) found.phone = "Please enter your mobile number";
    else if (!expected.includes(digits.length))
      found.phone = `${country.label} numbers have ${expected.join(" or ")} digits — you've entered ${digits.length}`;
    if (Object.keys(found).length) {
      setErrors(found);
      return;
    }
    setErrors({});
    setSending(true);

    const leadId = `usy-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const fullPhone = `${country.code}${digits}`;
    const now = new Date();
    const visitorTz = (() => {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone;
      } catch {
        return "";
      }
    })();
    const profile = [
      `Age ${answerText("age")}`,
      `Yoga before: ${answerText("experience")}`,
      `Wants: ${answerText("goals")}`,
      `Keep in mind: ${answerText("health")}`,
      `Time: ${answerText("time")}`,
    ].join(" · ");
    const goal = `FREE 14-DAY YOGA TRIAL (40+) · ${profile}`;
    const lead = {
      event: "us_yoga_trial_lead",
      plan: "yoga_trial",
      summary: `${goal} / ${visitorTz}`,
      source: "us-live-yoga",
      test: false,
      lead_id: leadId,
      name: cleanName,
      email: "",
      phone: fullPhone,
      country_code: country.code,
      phone_local: digits,
      goal,
      conditions: (answers.health ?? []).filter((v) => v !== "Nothing, I'm fine"),
      age_group: answerText("age"),
      experience: answerText("experience"),
      goals: answers.goals ?? [],
      preferred_time: answerText("time"),
      price_tier: "trial",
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
      const timer = setTimeout(() => ctrl.abort(), 3000);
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

    // Advanced matching for the US (country us, phone with country code), then the conversion events.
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
    trackPixel("Lead", { content_name: "us_live_yoga_trial", value: 0, currency: "USD" }, leadId);
    trackPixel("StartTrial", { value: "0.00", currency: "USD", predicted_ltv: "120.00" }, `${leadId}-t`);

    // One-time hand-off code (when the app offers it), so the app can fill in name + number by itself.
    let url = APP_SIGNUP_URL;
    if (SIGNUP_HANDOFF_URL) {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 6000); // 6 s (was 3 s: some sign-ups lost the code)
        const r = await fetch(SIGNUP_HANDOFF_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // Time zone + form answers go to our own database only (never to Meta).
          body: JSON.stringify({
            name: cleanName,
            phone: fullPhone,
            source: "us-live-yoga",
            timezone: visitorTz,
            answers: {
              age_group: answerText("age"),
              experience: answerText("experience"),
              goals: answers.goals ?? [],
              conditions: (answers.health ?? []).filter((x) => x !== "Nothing, I'm fine"),
              preferred_time: answerText("time"),
            },
          }),
          signal: ctrl.signal,
        });
        clearTimeout(timer);
        const j = r.ok ? await r.json().catch(() => null) : null;
        if (j && typeof j.code === "string" && /^[A-Za-z0-9_-]{4,64}$/.test(j.code)) { url += `&pf=${encodeURIComponent(j.code)}`; setPrefilled(true); }
      } catch {
        /* without the code the app simply asks for the number again */
      }
    }
    appUrlRef.current = url;
    setSending(false);
    setDone(true);
    window.setTimeout(() => goToApp(), 6000);
  };

  const appUrlRef = useRef(APP_SIGNUP_URL);
  const leftRef = useRef(false);
  const goToApp = () => {
    if (leftRef.current) return;
    leftRef.current = true;
    trackPixel("TrialAppSignup", { page: "us-live-yoga" }, undefined, true);
    window.location.href = appUrlRef.current;
  };

  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-emerald-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <img src={svasthaLogo} alt="SVASTHA" className="h-9 w-9 rounded-full" />
            <span className="text-lg font-extrabold tracking-wide text-emerald-800">SVASTHA</span>
            <span className="ml-2 hidden rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 sm:inline">🇺🇸 Live yoga, US time</span>
          </div>
          <button onClick={() => openForm("topbar")} className="rounded-full bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800">
            Start free trial
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-br from-emerald-50 via-amber-50 to-white px-4 pb-14 pt-10 md:pt-16">
        <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-2">
          <div className="text-center md:text-left">
            <span className="inline-block rounded-full bg-emerald-700 px-4 py-1 text-sm font-bold uppercase tracking-wider text-white">Free 14-day trial · Beginner-friendly</span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight md:text-5xl">
              Gentle <span className="text-emerald-700">live yoga</span> for 40+, with Indian teachers, on US time
            </h1>
            <p className="mt-5 text-lg text-gray-700">
              Live on Zoom, in Hindi and English, with a teacher who can see you and adjust every pose for you. Mornings 7–9 AM Eastern, evenings 5–8 PM Pacific, Monday to Friday.
            </p>
            <ul className="mx-auto mt-5 max-w-md space-y-2 text-left text-gray-800 md:mx-0">
              <li>✅ Made for beginners: no flexibility needed</li>
              <li>✅ Easier and chair options whenever you need them</li>
              <li>✅ Recordings of every class</li>
              <li>✅ No card needed for the 14 days</li>
            </ul>
            <div className="mt-8 md:flex md:justify-start">
              <Cta onClick={() => openForm("hero")} />
            </div>
            <p className="mt-4 text-sm font-semibold text-gray-600">⭐ Over 10,000 people helped by SVASTHA</p>
          </div>
          <div className="overflow-hidden rounded-3xl shadow-2xl ring-1 ring-black/5">
            <video src={TEACHERS[0].video} poster={TEACHERS[0].poster} controls playsInline preload="none" className="aspect-video w-full bg-black" />
            <div className="bg-white px-4 py-3 text-sm text-gray-700">▶ Meet Karishma, one of your teachers</div>
          </div>
        </div>
      </section>

      {/* Why */}
      <section className="px-4 py-14">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-3xl font-extrabold md:text-4xl">Why members in their 40s, 50s and 60s stay with us for years</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-4">
            {[
              ["🧘", "Gentle and beginner-friendly", "Slow, clear instructions. Start where you are; there is no pressure to keep up."],
              ["👀", "A real teacher who sees you", "Not a recorded video. Your teacher watches, corrects and greets you by name."],
              ["🕖", "On your time zone", "Seven live classes every weekday, morning and evening, in US time."],
              ["🏠", "Yoga the way we learned at home", "Indian teachers, pranayama and meditation, in Hindi and English."],
            ].map(([icon, title, text]) => (
              <div key={title} className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-6 text-center">
                <div className="text-4xl">{icon}</div>
                <h3 className="mt-3 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-gray-700">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="bg-white px-4 pb-14">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-3xl font-extrabold md:text-4xl">What gentle, regular yoga can do for you</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-gray-700">Small, steady practice adds up. This is what our members tell us they notice most.</p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["🤸", "Move more easily", "Loosen up stiff joints and feel more flexible in everyday life: bending, reaching, getting up from the floor."],
              ["⚖️", "Better balance and posture", "Feel steadier on your feet and stand a little taller."],
              ["💪", "Gentle strength", "Build strength in your legs, back and core, without strain or jumping."],
              ["😌", "A calmer mind", "Pranayama and meditation in every class help you unwind and relax before bed."],
              ["⚡", "More energy in your day", "A morning class to start fresh, or an evening class to let the day go."],
              ["🤝", "A friendly community", "Practise with other Indians across the US. Same faces, same teachers, every week."],
            ].map(([icon, title, text]) => (
              <div key={title} className="flex gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <div className="text-3xl">{icon}</div>
                <div>
                  <h3 className="text-lg font-bold">{title}</h3>
                  <p className="mt-1 text-gray-700">{text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-10 flex justify-center">
            <Cta onClick={() => openForm("benefits")} />
          </div>
        </div>
      </section>

      {/* Timetable */}
      <section className="bg-amber-50/60 px-4 py-14">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-center text-3xl font-extrabold md:text-4xl">Live classes in your time zone</h2>
          <p className="mt-3 text-center text-gray-700">Every class, every weekday. Times below are shown for you{tz ? ` (${tz})` : ""}, plus Eastern and Pacific.</p>
          <div className="mt-8 overflow-hidden rounded-2xl bg-white shadow ring-1 ring-black/5">
            <table className="w-full text-left text-sm md:text-base">
              <thead className="bg-emerald-700 text-white">
                <tr>
                  <th className="px-3 py-3">Your time</th>
                  <th className="px-3 py-3">Eastern</th>
                  <th className="px-3 py-3">Pacific</th>
                  <th className="hidden px-3 py-3 sm:table-cell">Teachers</th>
                </tr>
              </thead>
              <tbody>
                {[...SLOTS]
                  .sort((a, b) => localMinutes(a.ist) - localMinutes(b.ist))
                  .map((s) => {
                    const mine = fmt(slotInstant(s.ist));
                    const et = fmt(slotInstant(s.ist), "America/New_York");
                    const pt = fmt(slotInstant(s.ist), "America/Los_Angeles");
                    return (
                      <tr key={s.ist} className="border-t border-gray-100">
                        <td className="px-3 py-3 font-bold">
                          {mine.time} <span className="block text-xs font-normal text-gray-500">{dayRange(s.ist)}</span>
                        </td>
                        <td className="px-3 py-3">
                          {et.time} <span className="block text-xs text-gray-500">{dayRange(s.ist, "America/New_York")}</span>
                        </td>
                        <td className="px-3 py-3">
                          {pt.time} <span className="block text-xs text-gray-500">{dayRange(s.ist, "America/Los_Angeles")}</span>
                        </td>
                        <td className="hidden px-3 py-3 text-gray-700 sm:table-cell">{s.teachers}</td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-center text-sm text-gray-600">
            New to yoga? Start with Gentle Stretch, Restore &amp; Relax, Yin or Mobility. Ask for easier or chair options any time; your teacher can see you.
          </p>
          <div className="mt-8 flex justify-center">
            <Cta onClick={() => openForm("timetable")} />
          </div>
        </div>
      </section>

      {/* Teachers */}
      <section className="px-4 py-14">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-3xl font-extrabold md:text-4xl">Meet your teachers</h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {TEACHERS.map((t) => (
              <div key={t.name} className="overflow-hidden rounded-2xl bg-white shadow ring-1 ring-black/5">
                {t.video ? (
                  <video src={t.video} poster={t.poster} controls playsInline preload="none" className="aspect-video w-full bg-black" />
                ) : (
                  <img src={t.image} alt={t.full} className="aspect-video w-full object-cover object-top" />
                )}
                <div className="p-5">
                  <h3 className="text-xl font-bold">{t.full}</h3>
                  <p className="mt-1 text-gray-700">{t.line}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Who can join */}
      <section className="px-4 py-14">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-center text-3xl font-extrabold md:text-4xl">Who can join?</h2>
          <p className="mt-3 text-center text-gray-700">If you can sit on a chair, you can start.</p>
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {[
              ["40, 50, 60 or older", "and want to stay active, flexible and independent."],
              ["Complete beginners", "who have never done yoga, or are coming back to it after many years."],
              ["Anyone who finds the floor hard", "Chair options are shown in class, so you can follow along seated."],
              ["Busy professionals", "Morning and evening classes on US time fit around work."],
              ["Couples and friends", "Practise side by side from your living room."],
              ["Anywhere in the US", "All you need is a mat, water and a phone, tablet or laptop with Zoom."],
            ].map(([title, text]) => (
              <li key={title} className="flex gap-3 rounded-2xl bg-emerald-50/60 p-5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-sm font-bold text-white">✓</span>
                <p className="text-gray-800">
                  <span className="font-bold">{title}</span> {text}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-center text-sm text-gray-600">Have a health condition, recent surgery or are pregnant? Please check with your doctor first, and tell your teacher before class.</p>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-emerald-50 px-4 py-14">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-center text-3xl font-extrabold md:text-4xl">Start in 3 easy steps</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              ["1", "Tell us about you", "5 quick taps so your teacher knows you, then your name and WhatsApp number. No card."],
              ["2", "Enter your WhatsApp code", "We send a 6-digit code to your WhatsApp. Type it on the next page and your 14 days start right away."],
              ["3", "Join your first class", "Open Yoga Classes, pick a gentle class and tap Join at class time."],
            ].map(([n, title, text]) => (
              <div key={n} className="rounded-2xl bg-white p-6 text-center shadow-sm">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-700 text-xl font-extrabold text-white">{n}</div>
                <h3 className="mt-4 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-gray-700">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-gray-50 px-4 py-14">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-center text-3xl font-extrabold md:text-4xl">Questions</h2>
          <div className="mt-8 space-y-3">
            {FAQS.map((f) => (
              <details key={f.q} className="group rounded-xl bg-white p-5 shadow-sm">
                <summary className="cursor-pointer list-none text-lg font-semibold">
                  {f.q} <span className="float-right text-emerald-700 group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-gray-700">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-emerald-800 px-4 py-14 text-center text-white">
        <h2 className="text-3xl font-extrabold md:text-4xl">Your first gentle class could be tomorrow morning</h2>
        <p className="mx-auto mt-3 max-w-xl text-emerald-50">14 days of live yoga with Indian teachers, on US time. Beginner-friendly. No card needed.</p>
        <div className="mt-8 flex justify-center">
          <Cta onClick={() => openForm("footer")} light />
        </div>
        <p className="mt-10 text-xs text-emerald-200">SVASTHA · Yoga & nutrition by Sumit Sharma and team · Please consult your doctor before starting any exercise programme.</p>
      </section>

      {/* Sticky mobile button */}
      {!open && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-emerald-100 bg-white/95 p-3 md:hidden">
          <button onClick={() => openForm("sticky")} className="w-full rounded-full bg-emerald-700 py-3 text-lg font-bold text-white">
            Start my free 14 days
          </button>
        </div>
      )}

      {/* Form modal */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={() => !sending && setOpen(false)}>
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-6 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            {!done ? (
              <>
                <div className="flex items-center justify-between">
                  {step > 0 ? (
                    <button onClick={() => goStep(step - 1)} className="text-sm font-semibold text-emerald-700">
                      ← Back
                    </button>
                  ) : (
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Your free 14 days</span>
                  )}
                  <button onClick={() => setOpen(false)} className="text-2xl text-gray-400" aria-label="Close">
                    ×
                  </button>
                </div>
                <div className="mt-3 flex gap-1.5" aria-hidden>
                  {Array.from({ length: contactStep + 1 }).map((_, i) => (
                    <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-emerald-600" : "bg-emerald-100"}`} />
                  ))}
                </div>

                {step < contactStep ? (
                  (() => {
                    const q = QUESTIONS[step];
                    const chosen = answers[q.id] ?? [];
                    return (
                      <div className="mt-5">
                        <p className="text-xs font-semibold text-gray-500">
                          Question {step + 1} of {contactStep}
                        </p>
                        <h3 className="mt-1 text-2xl font-extrabold leading-snug">{q.title}</h3>
                        {q.hint && <p className="mt-1 text-sm text-gray-600">{q.hint}</p>}
                        <div className={`mt-4 grid gap-2.5 ${q.options.length > 4 ? "grid-cols-2" : "grid-cols-1"}`}>
                          {q.options.map((o) => {
                            const on = chosen.includes(o.v);
                            return (
                              <button
                                key={o.v}
                                onClick={() => pick(q.id, o.v, !!q.multi, q.none)}
                                className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-base font-semibold transition ${
                                  on ? "border-emerald-600 bg-emerald-50 text-emerald-900" : "border-gray-200 bg-white hover:border-emerald-300"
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
                          <button onClick={() => goStep(step + 1)} className="mt-5 w-full rounded-full bg-emerald-700 py-4 text-lg font-bold text-white">
                            {chosen.length ? "Next →" : "Skip →"}
                          </button>
                        )}
                      </div>
                    );
                  })()
                ) : (
                  <div className="mt-5">
                    <p className="text-xs font-semibold text-gray-500">Last step</p>
                    <h3 className="mt-1 text-2xl font-extrabold leading-snug">Lovely! Where should we send your code?</h3>
                    <p className="mt-1 text-sm text-gray-600">Your teacher will have your answers before your first class.</p>
                    <div className="mt-4 space-y-4">
                      <label className="block">
                        <span className="text-sm font-semibold">Your name</span>
                        <input ref={nameRef} value={name} onChange={(e) => { setName(e.target.value); if (errors.name) setErrors((x) => ({ ...x, name: "" })); }} className="mt-1 w-full rounded-xl border px-4 py-3 text-lg" placeholder="Full name" autoComplete="name" />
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
                                {TRIAL_COUNTRIES.map((c) => (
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
                          <input value={phone} onChange={(e) => { setPhone(e.target.value); if (errors.phone) setErrors((x) => ({ ...x, phone: "" })); }} inputMode="tel" autoComplete="tel-national" className="w-full rounded-xl border px-4 py-3 text-lg" placeholder="WhatsApp number" aria-label="WhatsApp number" />
                        </div>
                        {errors.phone && <span className="text-sm text-red-600">{errors.phone}</span>}
                      </div>
                      <div className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">
                        <p className="font-bold">📱 What happens next</p>
                        <ol className="mt-2 list-decimal space-y-1 pl-5">
                          <li>On the next page, confirm this same number.</li>
                          <li>
                            We send you a <b>6-digit code on WhatsApp</b>.
                          </li>
                          <li>Type that code in. Your free 14 days start right away.</li>
                        </ol>
                      </div>
                      <button onClick={submit} disabled={sending} className="w-full rounded-full bg-emerald-700 py-4 text-lg font-bold text-white disabled:opacity-60">
                        {sending ? "One moment…" : "Continue to get my code →"}
                      </button>
                      <p className="text-center text-xs text-gray-500">No card. Nothing to pay. We'll never share your number.</p>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center">
                <div className="text-5xl">🎉</div>
                <h3 className="mt-2 text-2xl font-extrabold">Thank you, {name.trim().split(/\s+/)[0]}!</h3>
                <p className="mt-2 text-gray-700">We're opening the SVASTHA page where your trial starts.</p>
                <div className="mt-4 rounded-2xl bg-emerald-50 p-4 text-left text-sm text-emerald-900">
                  <p className="font-bold">On the next page:</p>
                  <ol className="mt-2 list-decimal space-y-1 pl-5">
                    {prefilled ? (
                      <li>
                        Your number <b>{countryCode} {phone.replace(/\D/g, "")}</b> is already filled in for you.
                      </li>
                    ) : (
                      <li>
                        Confirm your number: <b>{countryCode} {phone.replace(/\D/g, "")}</b>
                      </li>
                    )}
                    <li>
                      Open <b>WhatsApp</b>: you'll get a 6-digit code from SVASTHA.
                    </li>
                    <li>Type the code in. Your free 14 days start right away.</li>
                  </ol>
                </div>
                <p className="mt-3 text-sm text-gray-600">Our team will also message you on WhatsApp to help with your first class.</p>
                <div className="mx-auto mt-5 h-1.5 w-40 overflow-hidden rounded-full bg-emerald-100">
                  <div className="h-full w-full origin-left bg-emerald-600" style={{ animation: "svgrow 6s linear forwards" }} />
                </div>
                <style>{`@keyframes svgrow{from{transform:scaleX(0)}to{transform:scaleX(1)}}`}</style>
                <button onClick={goToApp} className="mt-5 w-full rounded-full bg-emerald-700 py-4 text-lg font-bold text-white">
                  Continue →
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default UsLiveYoga;
