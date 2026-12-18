import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Lock } from "lucide-react";
import { BeforeAfterDashboardCard } from "@/components/gamification/BeforeAfterDashboardCard";
import sumitSharmaImage from "@/assets/sumit sharma.png";
import svasthaLogo from "@/assets/svastha.png";
import { PROOF } from "@/config/masterclass";
import { sendCrmLead, trackPixel } from "@/lib/crmLead";
import { applyMetaUserData, saveMetaUserData } from "@/lib/metaUserData";
import { ErrorText, chipClass, fieldClass, validateName } from "@/components/masterclass/leadFormBits";

/**
 * Link-in-bio page: campaign.svastha.fit/healthy-life-by-sumit
 *
 * Sumit, 18 Dec 2026: no programme or Master Class cards here any more. The page does one
 * thing: a short form that captures a good lead and sends it to the SVASTHA CRM (through the
 * automator hook in sendCrmLead), where it becomes a call task in My Day.
 *
 * Lead quality: every answer goes into the CRM "details". The CRM scores leads by words, so
 * the "When" answer is worded on purpose: "start" (this week) raises the score, "browsing"
 * (just exploring) lowers it. Keep that if you change the wording.
 * No prices on this page, and the call is never called "free" (owner rules).
 */

const LEAD_SOURCE = "instagram_bio";
const WHATSAPP_NUMBER = "15557533653"; // +1 555-753-3653 (bot number), shown after the form only
const WHATSAPP_TEXT = "Hi, I just filled the form on Sumit's page. I want to know more.";
const SENT_KEY = "svastha_bio_lead_sent";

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
const HEALTH = ["Thyroid", "PCOS / PCOD", "Diabetes", "BP", "None"];
const WHEN = [
  { id: "now", label: "This week", note: "Ready to start this week" },
  { id: "month", label: "Within a month", note: "Plans to begin within a month" },
  { id: "later", label: "Just exploring", note: "Just browsing for now" },
] as const;
const HELP = [
  "A coach to guide me every day",
  "A diet plan from a dietitian",
  "Live yoga classes",
  "Not sure, tell me the options",
];

type Field = "name" | "phone" | "weight" | "health" | "when" | "help";
type Errors = Partial<Record<Field, string>>;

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

const Question = ({ n, children }: { n: number; children: React.ReactNode }) => (
  <p className="mb-2 text-[13px] font-semibold text-gray-800">
    <span className="mr-1.5 text-emerald-600">{n}.</span>
    {children} <span className="text-red-500">*</span>
  </p>
);

const BioLinkHub = () => {
  const [name, setName] = useState("");
  const [country, setCountry] = useState<CountryId>("IN");
  const [phone, setPhone] = useState("");
  const [weight, setWeight] = useState("");
  const [health, setHealth] = useState<string[]>([]);
  const [when, setWhen] = useState("");
  const [help, setHelp] = useState("");
  const [trap, setTrap] = useState(""); // hidden field: only bots fill it
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [sentName, setSentName] = useState<string | null>(null);
  const openedAt = useRef(Date.now());
  const formRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    trackPixel("ViewContent", { content_name: "Bio lead form" });
  }, []);

  const clear = (k: Field) =>
    setErrors((e) => {
      if (!e[k]) return e;
      const n = { ...e };
      delete n[k];
      return n;
    });

  const toggleHealth = (h: string) => {
    clear("health");
    setHealth((cur) => {
      if (h === "None") return cur.includes("None") ? [] : ["None"];
      const rest = cur.filter((x) => x !== "None");
      return rest.includes(h) ? rest.filter((x) => x !== h) : [...rest, h];
    });
  };

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => nameRef.current?.focus({ preventScroll: true }), 500);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const found: Errors = {
      name: validateName(name),
      phone: validatePhoneFor(country, phone),
      weight: weight ? undefined : "Please pick one",
      health: health.length ? undefined : "Please pick at least one",
      when: when ? undefined : "Please pick one",
      help: help ? undefined : "Please pick one",
    };
    (Object.keys(found) as Field[]).forEach((k) => found[k] === undefined && delete found[k]);
    if (Object.keys(found).length) {
      setErrors(found);
      if (found.name) nameRef.current?.focus();
      else if (found.phone) phoneRef.current?.focus();
      return;
    }

    const first = name.trim().split(/\s+/)[0];
    // A bot (hidden field filled, or sent within 3 seconds) sees the thank-you but nothing is sent.
    if (trap || Date.now() - openedAt.current < 3000) {
      setSentName(first);
      return;
    }

    setBusy(true);
    const w = WHEN.find((x) => x.id === when)!;
    const quality = when === "now" ? "HOT" : when === "month" ? "WARM" : "COLD";
    const countryName = COUNTRIES.find((x) => x.id === country)!.name;
    const details =
      `Instagram bio form · ${quality} · ${w.note} · Wants to lose ${weight} · ` +
      `Health: ${health.join(", ")} · Looking for: ${help} · Country: ${countryName}${utmNote()}`;

    const full = crmPhone(country, phone);
    saveMetaUserData({ name: name.trim(), phone: country === "IN" ? `91${phone}` : full.replace("+", "") });
    applyMetaUserData();
    trackPixel("Lead", { content_name: "Bio lead form", content_category: quality });

    await sendCrmLead({ name: name.trim(), phone: full, source: LEAD_SOURCE, details }, 4000);
    try {
      localStorage.setItem(SENT_KEY, String(Date.now()));
    } catch {
      /* not needed to work */
    }
    setBusy(false);
    setSentName(first);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openWhatsApp = () => {
    trackPixel("Contact", { content_name: "WhatsApp after bio form" });
    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_TEXT)}`,
      "_blank",
      "noopener,noreferrer",
    );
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

        {/* ── The form (or the thank-you) ─────────────────────────────── */}
        <motion.div
          ref={formRef}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.06 }}
          className="mt-8 scroll-mt-4 overflow-hidden rounded-3xl bg-white shadow-lg shadow-emerald-900/5 ring-1 ring-gray-100"
        >
          {sentName ? (
            <div className="px-6 py-10 text-center" role="status">
              <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
              <h2 className="mt-4 text-[22px] font-extrabold text-gray-900">Thank you, {sentName}!</h2>
              <p className="mx-auto mt-2 max-w-[19rem] text-[15px] leading-relaxed text-gray-600">
                We have your details. Our team will call you on WhatsApp soon to understand your goal
                and suggest the right way to begin.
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
          ) : (
            <div className="px-5 pb-6 pt-6">
              <div className="text-center">
                <h2 className="text-[21px] font-extrabold leading-snug text-gray-900">
                  Start your weight-loss journey
                </h2>
                <p className="mx-auto mt-1.5 max-w-[20rem] text-sm leading-relaxed text-gray-600">
                  Answer a few quick questions. Our team will call you to understand your goal and
                  suggest the right way to begin.
                </p>
              </div>

              {Object.keys(errors).length > 0 && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border-2 border-red-200 bg-red-50 px-3.5 py-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-600" />
                  <p className="text-xs font-medium text-red-700">Please complete the highlighted questions.</p>
                </div>
              )}

              <form onSubmit={submit} noValidate className="mt-5 space-y-5">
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
                      clear("name");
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
                        clear("phone");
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
                        clear("phone");
                      }}
                      autoComplete="tel-national"
                      placeholder={country === "IN" ? "10-digit number" : country === "OT" ? "Country code + number" : "Phone number"}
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

                <div>
                  <Question n={1}>How much weight do you want to lose?</Question>
                  <div className="grid grid-cols-2 gap-2">
                    {WEIGHT.map((x) => (
                      <button
                        key={x}
                        type="button"
                        aria-pressed={weight === x}
                        onClick={() => {
                          setWeight(x);
                          clear("weight");
                        }}
                        className={chipClass(weight === x, !!errors.weight)}
                      >
                        {x}
                      </button>
                    ))}
                  </div>
                  {errors.weight && <ErrorText>{errors.weight}</ErrorText>}
                </div>

                <div>
                  <Question n={2}>Do you have any of these? (pick all that apply)</Question>
                  <div className="flex flex-wrap gap-2">
                    {HEALTH.map((x) => (
                      <button
                        key={x}
                        type="button"
                        aria-pressed={health.includes(x)}
                        onClick={() => toggleHealth(x)}
                        className={chipClass(health.includes(x), !!errors.health)}
                      >
                        {x}
                      </button>
                    ))}
                  </div>
                  {errors.health && <ErrorText>{errors.health}</ErrorText>}
                </div>

                <div>
                  <Question n={3}>When do you want to begin?</Question>
                  <div className="grid grid-cols-3 gap-2">
                    {WHEN.map((x) => (
                      <button
                        key={x.id}
                        type="button"
                        aria-pressed={when === x.id}
                        onClick={() => {
                          setWhen(x.id);
                          clear("when");
                        }}
                        className={chipClass(when === x.id, !!errors.when)}
                      >
                        {x.label}
                      </button>
                    ))}
                  </div>
                  {errors.when && <ErrorText>{errors.when}</ErrorText>}
                </div>

                <div>
                  <Question n={4}>What help are you looking for?</Question>
                  <div className="grid grid-cols-1 gap-2">
                    {HELP.map((x) => (
                      <button
                        key={x}
                        type="button"
                        aria-pressed={help === x}
                        onClick={() => {
                          setHelp(x);
                          clear("help");
                        }}
                        className={`${chipClass(help === x, !!errors.help)} text-left`}
                      >
                        {x}
                      </button>
                    ))}
                  </div>
                  {errors.help && <ErrorText>{errors.help}</ErrorText>}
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
            </div>
          )}
        </motion.div>
      </div>

      {/* ── Can I trust it ──────────────────────────────────────────────── */}
      <div className="mx-auto mt-12 max-w-4xl px-4">
        <h2 className="mb-4 text-center text-lg font-extrabold text-gray-900">Real people. Real results.</h2>
        <BeforeAfterDashboardCard />
      </div>

      <div className="mx-auto mt-8 max-w-md px-5">
        {!sentName && (
          <button
            type="button"
            onClick={scrollToForm}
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
