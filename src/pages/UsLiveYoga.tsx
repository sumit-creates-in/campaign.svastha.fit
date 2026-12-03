import { useEffect, useMemo, useRef, useState } from "react";
import { useMeta } from "@/hooks/useMeta";
import { US_LEAD_WEBHOOK_URL, PHONE_COUNTRIES } from "@/config/usMasterclass";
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

const APP_SIGNUP_URL = "https://svastha.fit/auth/signup?redirect=%2Fyoga-classes";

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
  const [countryCode, setCountryCode] = useState<string>(PHONE_COUNTRIES[0].code);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [experience, setExperience] = useState("");
  const [age, setAge] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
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
    setTimeout(() => nameRef.current?.focus(), 200);
  };

  const country = PHONE_COUNTRIES.find((c) => c.code === countryCode) ?? PHONE_COUNTRIES[0];

  const submit = async () => {
    const cleanName = name.trim();
    const digits = phone.replace(/\D/g, "");
    const cleanEmail = email.trim().toLowerCase();
    const found: Record<string, string> = {};
    if (cleanName.length < 2) found.name = "Please enter your name";
    const expected: readonly number[] = country.digits;
    if (!digits) found.phone = "Please enter your mobile number";
    else if (!expected.includes(digits.length))
      found.phone = `${country.label} numbers have ${expected.join(" or ")} digits — you've entered ${digits.length}`;
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) found.email = "That email doesn't look right";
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
    const goal = ["FREE 14-DAY YOGA TRIAL (40+)", experience && `yoga: ${experience}`, age && `age ${age}`].filter(Boolean).join(" · ");
    const lead = {
      event: "us_yoga_trial_lead",
      plan: "yoga_trial",
      summary: `${goal} / ${visitorTz}`,
      source: "us-live-yoga",
      test: false,
      lead_id: leadId,
      name: cleanName,
      email: cleanEmail,
      phone: fullPhone,
      country_code: country.code,
      phone_local: digits,
      goal,
      conditions: [] as string[],
      price_tier: "trial",
      amount: 0,
      currency: "USD",
      paid: false,
      experience,
      age_group: age,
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
    saveMetaUserData({ name: cleanName, phone: fullPhone, email: cleanEmail });
    try {
      const fbq = (window as unknown as { fbq?: (...a: unknown[]) => void }).fbq;
      if (typeof fbq === "function") {
        const am: Record<string, string> = { country: "us", ph: fullPhone.replace(/\D/g, "") };
        if (cleanEmail) am.em = cleanEmail;
        const fn = cleanName.split(/\s+/)[0]?.toLowerCase();
        if (fn) am.fn = fn;
        fbq("init", META_PIXEL_ID, am);
      }
    } catch {
      /* ignore */
    }
    trackPixel("Lead", { content_name: "us_live_yoga_trial", value: 0, currency: "USD" }, leadId);
    trackPixel("StartTrial", { value: "0.00", currency: "USD", predicted_ltv: "120.00" }, `${leadId}-t`);

    setSending(false);
    setDone(true);
  };

  const goToApp = () => {
    trackPixel("TrialAppSignup", { page: "us-live-yoga" }, undefined, true);
    window.location.href = APP_SIGNUP_URL;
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
              ["1", "Sign up here", "Your name and mobile number. No card."],
              ["2", "Create your login", "Use the same number; you get a code on WhatsApp. Your 14 days start right away."],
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
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Step 1 of 2 · Free 14-day trial</p>
                    <h3 className="mt-1 text-2xl font-extrabold">Start your free 14 days</h3>
                  </div>
                  <button onClick={() => setOpen(false)} className="text-2xl text-gray-400" aria-label="Close">
                    ×
                  </button>
                </div>
                <div className="mt-5 space-y-4">
                  <label className="block">
                    <span className="text-sm font-semibold">Your name</span>
                    <input ref={nameRef} value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-xl border px-4 py-3 text-lg" placeholder="Full name" autoComplete="name" />
                    {errors.name && <span className="text-sm text-red-600">{errors.name}</span>}
                  </label>
                  <label className="block">
                    <span className="text-sm font-semibold">Mobile number (WhatsApp)</span>
                    <div className="mt-1 flex gap-2">
                      <select value={countryCode} onChange={(e) => setCountryCode(e.target.value)} className="rounded-xl border px-2 py-3 text-lg">
                        {PHONE_COUNTRIES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.flag} {c.code}
                          </option>
                        ))}
                      </select>
                      <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel-national" className="w-full rounded-xl border px-4 py-3 text-lg" placeholder="Mobile number" />
                    </div>
                    {errors.phone && <span className="text-sm text-red-600">{errors.phone}</span>}
                  </label>
                  <label className="block">
                    <span className="text-sm font-semibold">
                      Email <span className="font-normal text-gray-500">(optional, for class reminders)</span>
                    </span>
                    <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" className="mt-1 w-full rounded-xl border px-4 py-3 text-lg" placeholder="you@example.com" />
                    {errors.email && <span className="text-sm text-red-600">{errors.email}</span>}
                  </label>
                  <div>
                    <span className="text-sm font-semibold">Have you done yoga before?</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {["Never", "A little", "Regularly"].map((o) => (
                        <button key={o} type="button" onClick={() => setExperience(o)} className={`rounded-full border px-4 py-2 ${experience === o ? "border-emerald-700 bg-emerald-700 text-white" : "border-gray-300"}`}>
                          {o}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="text-sm font-semibold">Your age group</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {["Under 40", "40–49", "50–59", "60+"].map((o) => (
                        <button key={o} type="button" onClick={() => setAge(o)} className={`rounded-full border px-4 py-2 ${age === o ? "border-emerald-700 bg-emerald-700 text-white" : "border-gray-300"}`}>
                          {o}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button onClick={submit} disabled={sending} className="w-full rounded-full bg-emerald-700 py-4 text-lg font-bold text-white disabled:opacity-60">
                    {sending ? "Saving…" : "Continue →"}
                  </button>
                  <p className="text-center text-xs text-gray-500">No card. Nothing is charged. We'll never share your number.</p>
                </div>
              </>
            ) : (
              <div className="text-center">
                <div className="text-5xl">🎉</div>
                <p className="mt-2 text-xs font-bold uppercase tracking-wider text-emerald-700">Step 2 of 2</p>
                <h3 className="mt-1 text-2xl font-extrabold">Create your SVASTHA login</h3>
                <p className="mt-3 text-gray-700">
                  Use the <b>same mobile number</b> ({countryCode} {phone.replace(/\D/g, "")}). You'll get a code on WhatsApp. Your free 14 days start as soon as you're in.
                </p>
                <button onClick={goToApp} className="mt-6 w-full rounded-full bg-emerald-700 py-4 text-lg font-bold text-white">
                  Create my login →
                </button>
                <p className="mt-4 text-sm text-gray-600">Then open Yoga Classes and tap Join at class time. Start with a gentle class.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default UsLiveYoga;
