import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Heart, Loader2, Lock } from "lucide-react";
import { BeforeAfterDashboardCard } from "@/components/gamification/BeforeAfterDashboardCard";
import sumitSharmaImage from "@/assets/sumit sharma.png";
import svasthaLogo from "@/assets/svastha.png";
import { PROOF, SOCIAL } from "@/config/masterclass";
import { sendCrmLead, trackPixel } from "@/lib/crmLead";
import { applyMetaUserData, saveMetaUserData } from "@/lib/metaUserData";
import { ErrorText, chipClass, fieldClass, validateName } from "@/components/masterclass/leadFormBits";

/**
 * Link-in-bio page: campaign.svastha.fit/healthy-life-by-sumit
 *
 * Sumit, 18 Dec 2026: no programme or Master Class cards. The page is one step-by-step form
 * (one question per screen) that sends a good lead to the SVASTHA CRM through the automator
 * hook in sendCrmLead, where it becomes a call task in My Day.
 *
 * Paid-plan check (Sumit, 18 Dec: "people book a call looking for free stuff"): same wording and
 * rule as the chat bots (One Mind, 18 Dec): Yes = HOT, Maybe = WARM, "only free" = no call and
 * NOT sent to the CRM (the CRM has no list that keeps them off the callers' list).
 *
 * The CRM scores leads by words in "details": "join" / "start" raise it, "browsing" lowers it,
 * "link" also raises it, so never use that word. Keep this in mind if you change the notes below.
 * No "free" for our calls or classes (owner rule).
 */

const LEAD_SOURCE = "instagram_bio";
const WHATSAPP_NUMBER = "15557533653"; // +1 555-753-3653 (bot number), shown after the form only
const WHATSAPP_TEXT = "Hi, I just filled the form on Sumit's page. I want to know more.";
const ENTRY_PRICE = "₹990"; // same as the chat bots' paid check (brain, 18 Dec 2026)

const COUNTRIES = [
  { id: "IN", label: "🇮🇳 +91", code: "91", name: "India" },
  { id: "US", label: "🇺🇸 +1", code: "1", name: "USA / Canada" },
  { id: "AE", label: "🇦🇪 +971", code: "971", name: "UAE" },
  { id: "GB", label: "🇬🇧 +44", code: "44", name: "UK" },
  { id: "AU", label: "🇦🇺 +61", code: "61", name: "Australia" },
  { id: "SG", label: "🇸🇬 +65", code: "65", name: "Singapore" },
  { id: "OT", label: "🌍 Other", code: "", name: "Other country" },
] as const;
type CountryId = (typeof COUNTRIES)[number]["id"];

const WEIGHT = ["Up to 5 kg", "5–10 kg", "10–20 kg", "More than 20 kg"];
const HEALTH = ["Thyroid", "PCOS / PCOD", "Diabetes", "BP", "None of these"];
const WHEN = [
  { id: "now", label: "This week", note: "Wants to begin this week" },
  { id: "month", label: "Within a month", note: "Wants to begin within a month" },
  { id: "later", label: "Just exploring", note: "Just browsing, no date in mind" },
] as const;
const HELP = [
  "A coach to guide me every day",
  "A diet plan from a dietitian",
  "Live yoga classes",
  "Not sure, tell me the options",
];
const PAID = [
  { id: "yes", label: "Yes, I'm ready for a paid plan", note: "YES to a paid plan (from Rs 990), ready to join" },
  { id: "maybe", label: "Maybe, if it suits my budget", note: "Unsure about the fee, wants the options explained" },
  { id: "no", label: "No, I only want free tips", note: "" },
] as const;

type Step = "weight" | "health" | "when" | "help" | "paid" | "contact";
const STEPS: Step[] = ["weight", "health", "when", "help", "paid", "contact"];

function validatePhoneFor(country: CountryId, digits: string) {
  if (!digits) return "Please enter your WhatsApp number";
  if (country === "IN") {
    if (digits.length !== 10) return `Needs 10 digits, you've entered ${digits.length}`;
    if (!/^[6-9]/.test(digits)) return "That number doesn't look right";
    return undefined;
  }
  if (country === "OT") {
    if (digits.length < 9 || digits.length > 15) return "Enter the full number with country code";
    return undefined;
  }
  if (digits.length < 7 || digits.length > 12) return "That number doesn't look right";
  return undefined;
}

/** What the CRM gets: 10 digits for India, "+<code><number>" for everyone else. */
function crmPhone(country: CountryId, digits: string) {
  if (country === "IN") return digits;
  if (country === "OT") return `+${digits}`;
  const c = COUNTRIES.find((x) => x.id === country)!;
  return `+${c.code}${digits}`;
}

function utmNote(): string {
  try {
    const p = new URLSearchParams(window.location.search);
    const parts = ["utm_source", "utm_medium", "utm_campaign", "utm_content"]
      .map((k) => (p.get(k) ? `${k.replace("utm_", "")}=${p.get(k)}` : ""))
      .filter(Boolean);
    // Not the word "link": the CRM scores it as buying intent.
    return parts.length ? ` · Came via: ${parts.join(", ")}` : "";
  } catch {
    return "";
  }
}

/** A big tap-to-answer option (one answer per screen moves on by itself). */
const Option = ({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    aria-pressed={selected}
    onClick={onClick}
    className={`no-heartbeat flex w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-[15px] font-semibold transition-all active:scale-[0.99] ${
      selected
        ? "border-emerald-500 bg-emerald-50 text-emerald-900"
        : "border-gray-200 bg-white text-gray-800 hover:border-gray-300"
    }`}
  >
    <span>{children}</span>
    <span
      className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border-2 ${
        selected ? "border-emerald-500 bg-emerald-500" : "border-gray-300"
      }`}
    >
      {selected && <span className="h-2 w-2 rounded-full bg-white" />}
    </span>
  </button>
);

const BioLinkHub = () => {
  const [stepIdx, setStepIdx] = useState(0);
  const [weight, setWeight] = useState("");
  const [health, setHealth] = useState<string[]>([]);
  const [when, setWhen] = useState("");
  const [help, setHelp] = useState("");
  const [paid, setPaid] = useState("");
  const [name, setName] = useState("");
  const [country, setCountry] = useState<CountryId>("IN");
  const [phone, setPhone] = useState("");
  const [trap, setTrap] = useState(""); // hidden field: only bots fill it
  const [errors, setErrors] = useState<{ name?: string; phone?: string; health?: string }>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<null | { kind: "lead"; first: string } | { kind: "free" }>(null);
  const openedAt = useRef(Date.now());
  const cardRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const advanceTimer = useRef<number>();

  const step = STEPS[stepIdx];

  useEffect(() => {
    window.scrollTo(0, 0);
    trackPixel("ViewContent", { content_name: "Bio lead form" });
    return () => window.clearTimeout(advanceTimer.current);
  }, []);

  /** Keep the question in view when the step changes (people scroll down to see results). */
  const keepInView = () => {
    const el = cardRef.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const goTo = (i: number) => {
    window.clearTimeout(advanceTimer.current);
    setStepIdx(i);
    keepInView();
  };

  /** Single answer: show the tick for a moment, then move on. */
  const pickAndNext = (setter: (v: string) => void, value: string, after?: () => void) => {
    setter(value);
    window.clearTimeout(advanceTimer.current);
    advanceTimer.current = window.setTimeout(() => {
      if (after) after();
      else goTo(stepIdx + 1);
    }, 220);
  };

  const toggleHealth = (h: string) => {
    setErrors((e) => ({ ...e, health: undefined }));
    setHealth((cur) => {
      if (h === "None of these") return cur.includes(h) ? [] : [h];
      const rest = cur.filter((x) => x !== "None of these");
      return rest.includes(h) ? rest.filter((x) => x !== h) : [...rest, h];
    });
  };

  const onPaid = (id: string) =>
    pickAndNext(setPaid, id, () => {
      if (id === "no") {
        // Free-only: no call and nothing sent to the CRM (Sumit, 18 Dec 2026).
        trackPixel("ViewContent", { content_name: "Bio form - free only" });
        setDone({ kind: "free" });
        keepInView();
      } else {
        goTo(STEPS.indexOf("contact"));
      }
    });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const found = { name: validateName(name), phone: validatePhoneFor(country, phone) };
    if (found.name || found.phone) {
      setErrors(found);
      if (found.name) nameRef.current?.focus();
      else phoneRef.current?.focus();
      return;
    }

    const first = name.trim().split(/\s+/)[0];
    // A bot (hidden field filled, or done within 5 seconds) sees the thank-you but nothing is sent.
    if (trap || Date.now() - openedAt.current < 5000) {
      setDone({ kind: "lead", first });
      return;
    }

    setBusy(true);
    const p = PAID.find((x) => x.id === paid)!;
    const w = WHEN.find((x) => x.id === when)!;
    // HOT = yes to a paid plan and a start date in mind; WARM = everyone else who did not say "only free".
    const quality = paid === "yes" && when !== "later" ? "HOT" : "WARM";
    const countryName = COUNTRIES.find((x) => x.id === country)!.name;
    const details =
      `Instagram bio form · ${quality} · ${p.note} · ${w.note} · Wants to lose ${weight} · ` +
      `Health: ${health.join(", ")} · Looking for: ${help} · Country: ${countryName}${utmNote()}`;

    const full = crmPhone(country, phone);
    saveMetaUserData({ name: name.trim(), phone: country === "IN" ? `91${phone}` : full.replace("+", "") });
    applyMetaUserData();
    trackPixel("Lead", { content_name: "Bio lead form", content_category: quality });

    await sendCrmLead({ name: name.trim(), phone: full, source: LEAD_SOURCE, details }, 4000);
    setBusy(false);
    setDone({ kind: "lead", first });
    keepInView();
  };

  const openWhatsApp = () => {
    trackPixel("Contact", { content_name: "WhatsApp after bio form" });
    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_TEXT)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const restart = () => {
    setDone(null);
    setPaid("");
    goTo(STEPS.indexOf("paid"));
  };

  const stepTitle: Record<Step, string> = {
    weight: "How much weight do you want to lose?",
    health: "Do you have any of these?",
    when: "When do you want to begin?",
    help: "What help are you looking for?",
    paid: "Are you okay with a paid plan?",
    contact: "Where should our team call you?",
  };

  return (
    <div className="min-h-screen bg-stone-50 pb-12">
      <div className="mx-auto max-w-md px-5 pt-10">
        {/* ── Who is this ─────────────────────────────────────────────── */}
        <motion.header
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center"
        >
          <div className="relative mx-auto h-24 w-24">
            <img
              src={sumitSharmaImage}
              alt="Sumit Sharma"
              className="h-24 w-24 rounded-full bg-orange-300 object-cover shadow-md ring-4 ring-white"
            />
            <img
              src={svasthaLogo}
              alt="Svastha"
              className="absolute -bottom-0.5 -right-0.5 h-8 w-8 rounded-full bg-white object-contain p-1 shadow ring-2 ring-white"
            />
          </div>
          <h1 className="mt-4 text-[22px] font-extrabold tracking-tight text-gray-900">Sumit Sharma</h1>
          <p className="mt-0.5 text-sm font-medium text-emerald-700">
            Yoga &amp; Nutrition Coach · Founder of SVASTHA
          </p>
          <p className="mx-auto mt-3 max-w-[19rem] text-[15px] leading-relaxed text-gray-600">
            Lose weight naturally with home-cooked Indian food, the right way to fast, and daily
            live yoga.
          </p>
          <p className="mt-3 text-xs font-semibold text-gray-400">
            {PROOF.transformations} transformations · {PROOF.instagramFollowers} on Instagram
          </p>
        </motion.header>

        {/* ── The step-by-step form ──────────────────────────────────── */}
        <div
          ref={cardRef}
          className="mt-8 scroll-mt-4 overflow-hidden rounded-3xl bg-white shadow-lg shadow-emerald-900/5 ring-1 ring-gray-100"
        >
          {done?.kind === "lead" ? (
            <div className="px-6 py-10 text-center" role="status">
              <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
              <h2 className="mt-4 text-[22px] font-extrabold text-gray-900">Thank you, {done.first}!</h2>
              <p className="mx-auto mt-2 max-w-[19rem] text-[15px] leading-relaxed text-gray-600">
                We have your details. Our team will call you on WhatsApp soon to understand your goal
                and suggest the right plan for you.
              </p>
              <p className="mt-4 text-[13px] text-gray-500">Please keep your phone close and save our call.</p>
              <button
                type="button"
                onClick={openWhatsApp}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3 text-sm font-bold text-white shadow-md transition-transform active:scale-[0.98]"
              >
                Message us on WhatsApp
              </button>
            </div>
          ) : done?.kind === "free" ? (
            <div className="px-6 py-10 text-center" role="status">
              <Heart className="mx-auto h-12 w-12 text-rose-500" />
              <h2 className="mt-4 text-[21px] font-extrabold text-gray-900">Thank you for being honest!</h2>
              <p className="mx-auto mt-2 max-w-[19rem] text-[15px] leading-relaxed text-gray-600">
                Our team calls only for our paid plans. Sumit shares tips on food, fasting and yoga on
                Instagram every day. Follow him there to keep learning.
              </p>
              <a
                href={SOCIAL.instagramProfile}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackPixel("Contact", { content_name: "Instagram after free-only" })}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-gray-900 px-6 py-3 text-sm font-bold text-white shadow-md"
              >
                Follow Sumit on Instagram
              </a>
              <button
                type="button"
                onClick={restart}
                className="mt-4 block w-full text-center text-[13px] font-semibold text-emerald-700 underline-offset-2 hover:underline"
              >
                Changed your mind? Go back
              </button>
            </div>
          ) : (
            <div className="px-5 pb-6 pt-5">
              {/* progress */}
              <div className="flex items-center justify-between">
                {stepIdx > 0 ? (
                  <button
                    type="button"
                    onClick={() => goTo(stepIdx - 1)}
                    className="no-heartbeat inline-flex items-center gap-1 rounded-full py-1 pr-2 text-xs font-semibold text-gray-500 hover:text-gray-900"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Back
                  </button>
                ) : (
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    Request a call
                  </span>
                )}
                <span className="text-xs font-semibold text-gray-400">
                  Step {stepIdx + 1} of {STEPS.length}
                </span>
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                <motion.div
                  className="h-full rounded-full bg-emerald-500"
                  initial={false}
                  animate={{ width: `${((stepIdx + 1) / STEPS.length) * 100}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>

              {stepIdx === 0 && (
                <p className="mt-4 text-sm leading-relaxed text-gray-600">
                  Answer 6 quick questions. Our team will call you to understand your goal and suggest
                  the right plan.
                </p>
              )}

              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -24 }}
                  transition={{ duration: 0.18 }}
                >
                  <h2 className="mt-4 text-[20px] font-extrabold leading-snug text-gray-900">
                    {stepTitle[step]}
                  </h2>

                  {step === "weight" && (
                    <div className="mt-4 space-y-2.5">
                      {WEIGHT.map((x) => (
                        <Option key={x} selected={weight === x} onClick={() => pickAndNext(setWeight, x)}>
                          {x}
                        </Option>
                      ))}
                    </div>
                  )}

                  {step === "health" && (
                    <>
                      <p className="mt-1 text-sm text-gray-500">Pick all that apply.</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {HEALTH.map((x) => (
                          <button
                            key={x}
                            type="button"
                            aria-pressed={health.includes(x)}
                            onClick={() => toggleHealth(x)}
                            className={`${chipClass(health.includes(x), !!errors.health)} px-4 py-2.5 text-sm`}
                          >
                            {x}
                          </button>
                        ))}
                      </div>
                      {errors.health && <ErrorText>{errors.health}</ErrorText>}
                      <button
                        type="button"
                        onClick={() => {
                          if (!health.length) {
                            setErrors((e) => ({ ...e, health: "Please pick at least one" }));
                            return;
                          }
                          goTo(stepIdx + 1);
                        }}
                        className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-gray-900 px-6 py-3.5 text-base font-bold text-white shadow-md transition-transform active:scale-[0.98]"
                      >
                        Next <ArrowRight className="h-5 w-5" />
                      </button>
                    </>
                  )}

                  {step === "when" && (
                    <div className="mt-4 space-y-2.5">
                      {WHEN.map((x) => (
                        <Option key={x.id} selected={when === x.id} onClick={() => pickAndNext(setWhen, x.id)}>
                          {x.label}
                        </Option>
                      ))}
                    </div>
                  )}

                  {step === "help" && (
                    <div className="mt-4 space-y-2.5">
                      {HELP.map((x) => (
                        <Option key={x} selected={help === x} onClick={() => pickAndNext(setHelp, x)}>
                          {x}
                        </Option>
                      ))}
                    </div>
                  )}

                  {step === "paid" && (
                    <>
                      <p className="mt-2 text-[15px] leading-relaxed text-gray-600">
                        Our coach will call you, understand your routine and suggest the right plan. Our
                        plans are paid, starting from just {ENTRY_PRICE}.
                      </p>
                      <div className="mt-4 space-y-2.5">
                        {PAID.map((x) => (
                          <Option key={x.id} selected={paid === x.id} onClick={() => onPaid(x.id)}>
                            {x.label}
                          </Option>
                        ))}
                      </div>
                    </>
                  )}

                  {step === "contact" && (
                    <form onSubmit={submit} noValidate className="mt-4 space-y-4">
                      {/* Bots fill every field; people never see this one. */}
                      <input
                        type="text"
                        name="company"
                        value={trap}
                        onChange={(e) => setTrap(e.target.value)}
                        tabIndex={-1}
                        autoComplete="off"
                        aria-hidden="true"
                        className="absolute -left-[9999px] h-0 w-0 opacity-0"
                      />

                      {(errors.name || errors.phone) && (
                        <div className="flex items-start gap-2 rounded-xl border-2 border-red-200 bg-red-50 px-3.5 py-2.5">
                          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-600" />
                          <p className="text-xs font-medium text-red-700">Please check the highlighted fields.</p>
                        </div>
                      )}

                      <div>
                        <label htmlFor="bio-name" className="mb-1.5 block text-[13px] font-semibold text-gray-800">
                          Your name <span className="text-red-500">*</span>
                        </label>
                        <input
                          id="bio-name"
                          ref={nameRef}
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            setErrors((x) => ({ ...x, name: undefined }));
                          }}
                          autoComplete="name"
                          placeholder="Full name"
                          className={fieldClass(!!errors.name)}
                        />
                        {errors.name && <ErrorText>{errors.name}</ErrorText>}
                      </div>

                      <div>
                        <label htmlFor="bio-phone" className="mb-1.5 block text-[13px] font-semibold text-gray-800">
                          WhatsApp number <span className="text-red-500">*</span>
                        </label>
                        <div
                          className={`flex items-stretch overflow-hidden rounded-xl border-2 transition-colors ${
                            errors.phone
                              ? "border-red-400 bg-red-50 focus-within:border-red-500"
                              : "border-gray-200 focus-within:border-emerald-500"
                          }`}
                        >
                          <select
                            aria-label="Country code"
                            value={country}
                            onChange={(e) => {
                              setCountry(e.target.value as CountryId);
                              setErrors((x) => ({ ...x, phone: undefined }));
                            }}
                            className="border-r-2 border-gray-200 bg-gray-50 px-2 text-base font-medium text-gray-700 outline-none"
                          >
                            {COUNTRIES.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                          <input
                            id="bio-phone"
                            ref={phoneRef}
                            type="tel"
                            inputMode="numeric"
                            value={phone}
                            onChange={(e) => {
                              setPhone(e.target.value.replace(/\D/g, "").slice(0, 15));
                              setErrors((x) => ({ ...x, phone: undefined }));
                            }}
                            autoComplete="tel-national"
                            placeholder={
                              country === "IN" ? "10-digit number" : country === "OT" ? "Country code + number" : "Phone number"
                            }
                            aria-invalid={!!errors.phone}
                            className="w-full min-w-0 bg-transparent px-3.5 py-2.5 text-base text-gray-900 outline-none"
                          />
                        </div>
                        {errors.phone ? (
                          <ErrorText>{errors.phone}</ErrorText>
                        ) : (
                          <p className="mt-1 text-[11px] text-gray-500">Our team will call you on this number.</p>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={busy}
                        className="flex w-full items-center justify-center gap-2 rounded-full bg-gray-900 px-6 py-4 text-base font-bold text-white shadow-md transition-transform active:scale-[0.98] disabled:opacity-70"
                      >
                        {busy ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" /> Sending…
                          </>
                        ) : (
                          <>
                            Request my call <ArrowRight className="h-5 w-5" />
                          </>
                        )}
                      </button>
                      <p className="flex items-center justify-center gap-1.5 text-[11px] text-gray-500">
                        <Lock className="h-3.5 w-3.5 text-emerald-600" />
                        Your details stay with the SVASTHA team. No spam.
                      </p>
                    </form>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      {/* ── Can I trust it ──────────────────────────────────────────────── */}
      <div className="mx-auto mt-12 max-w-4xl px-4">
        <h2 className="mb-4 text-center text-lg font-extrabold text-gray-900">Real people. Real results.</h2>
        <BeforeAfterDashboardCard />
      </div>

      <div className="mx-auto mt-8 max-w-md px-5">
        {!done && (
          <button
            type="button"
            onClick={() => cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 px-6 py-4 text-base font-bold text-white shadow-lg shadow-emerald-600/20 transition-transform active:scale-[0.98]"
          >
            Request my call
            <ArrowRight className="h-5 w-5" />
          </button>
        )}
        <p className="mt-8 text-center text-xs text-gray-400">© SVASTHA</p>
      </div>
    </div>
  );
};

export default BioLinkHub;
