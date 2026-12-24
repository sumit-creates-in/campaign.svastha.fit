import { useEffect, useRef, useState } from "react";
import { X, Loader2, ShieldCheck, AlertCircle, ArrowLeft, ArrowRight, CalendarDays, Check } from "lucide-react";
import { indiaMobile } from "@/lib/indiaMobile";
import { Button } from "@/components/ui/button";
import {
  MASTERCLASS,
  PRICING,
  buildRazorpayUrl,
  openSessions,
  rememberChosenSession,
  shortSessionLabel,
} from "@/config/masterclass";
import { SUPPORT_WHATSAPP } from "@/config/twelveWeekOffer";
import { applyMetaUserData, saveMetaUserData } from "@/lib/metaUserData";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** Shown as "← Back to options" when the visitor came from the choice screen. */
  onBack?: () => void;
}

const GOALS = [
  "Lose 5–10 kg",
  "Lose 10–20 kg",
  "Lose 20 kg or more",
  "Reverse a health condition",
];

/**
 * What the button says, when it differs from the saved value (8 Dec 2026: no
 * cure wording on the page). The saved goal stays "Reverse a health condition"
 * so the CRM and automator steps that read it keep working.
 */
const GOAL_LABELS: Record<string, string> = {
  "Reverse a health condition": "Feel healthier and more energetic",
};

const CONDITION_OPTIONS = [
  "PCOS / PCOD",
  "Thyroid",
  "Type 2 Diabetes",
  "High BP",
  "Fatty Liver",
  "High Cholesterol",
  "Joint Pain",
  "None of these",
];

type Step = "date" | "goal" | "details";

const STEP_TITLES: Record<Step, string> = {
  date: "When will you join?",
  goal: "What is your goal?",
  details: "Where should we send your Zoom link?",
};

type FieldErrors = {
  session?: string;
  name?: string;
  phone?: string;
  email?: string;
  goal?: string;
};

/** Meta Pixel is loaded in index.html; guard in case it is blocked. */
function trackPixel(event: string, data?: Record<string, unknown>) {
  try {
    const fbq = (window as unknown as { fbq?: (...a: unknown[]) => void }).fbq;
    if (typeof fbq === "function") fbq("track", event, data);
  } catch {
    /* tracking must never block the user */
  }
}

/**
 * 9 Dec 2026 (Sumit): see where people drop between "Reserve" and paying.
 * MCFormOpen (form shown) → MCFormStart (typed anything) → MCFormError (pressed
 * the button with something missing) → Lead/InitiateCheckout (sent to Razorpay),
 * or MCFormClose (closed it without going to pay).
 */
function trackCustom(event: string, data?: Record<string, unknown>) {
  try {
    const fbq = (window as unknown as { fbq?: (...a: unknown[]) => void }).fbq;
    if (typeof fbq === "function") fbq("trackCustom", event, data);
  } catch {
    /* tracking must never block the user */
  }
}

export const MasterClassRegistrationModal = ({ isOpen, onClose, onBack }: Props) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [goal, setGoal] = useState("");
  // 10 Dec 2026 (Sumit): the page shows no date; the visitor picks one here.
  // With a single open date it is picked already.
  const sessions = openSessions();
  const [sessionIso, setSessionIso] = useState(() =>
    sessions.length === 1 ? sessions[0].startsAt : "",
  );
  const chosen = sessions.find((x) => x.startsAt === sessionIso);
  const [conditions, setConditions] = useState<string[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 10 Dec 2026 (Sumit): the one long form was too long on a phone. Now short
  // steps, one question each: date (only when there is a choice) → goal → details.
  const steps: Step[] = sessions.length > 1 ? ["date", "goal", "details"] : ["goal", "details"];
  const [stepIndex, setStepIndex] = useState(0);
  const step = steps[Math.min(stepIndex, steps.length - 1)];

  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    startedRef.current = false;
    setStepIndex(0);
    trackCustom("MCFormOpen", { page: "masterclass" });
  }, [isOpen]);

  if (!isOpen) return null;

  // 19 Dec 2026: the 20 Dec class was cancelled and no next date is set yet.
  if (sessions.length === 0) {
    const ask = encodeURIComponent("Hi, please tell me the date of the next \"My Weight Loss Plan\" live workshop.");
    return (
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4">
        <div className="relative w-full max-w-md rounded-t-3xl bg-white px-6 pb-7 pt-6 text-center shadow-2xl sm:rounded-3xl">
          <button onClick={onClose} className="absolute right-4 top-4 text-gray-400 hover:text-gray-900" aria-label="Close">
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
          <CalendarDays className="mx-auto h-10 w-10 text-emerald-600" />
          <h3 className="mt-3 text-xl font-bold text-gray-900">New date coming soon</h3>
          <p className="mt-2 text-sm text-gray-600">
            The next {MASTERCLASS.name} workshop with Sumit Sharma has not been announced yet. Message us on WhatsApp
            and we will tell you the date.
          </p>
          <a
            href={`https://wa.me/${SUPPORT_WHATSAPP}?text=${ask}`}
            className="mt-5 block w-full rounded-2xl bg-emerald-600 px-4 py-3.5 text-base font-bold text-white hover:bg-emerald-700"
          >
            Message us on WhatsApp
          </a>
        </div>
      </div>
    );
  }

  const goToStep = (index: number) => {
    setStepIndex(index);
    trackCustom("MCFormStep", { page: "masterclass", step: steps[index] });
    if (steps[index] === "details") setTimeout(() => nameRef.current?.focus(), 250);
  };
  const next = () => goToStep(Math.min(stepIndex + 1, steps.length - 1));
  const back = () => goToStep(Math.max(stepIndex - 1, 0));

  const markStarted = () => {
    if (startedRef.current) return;
    startedRef.current = true;
    trackCustom("MCFormStart", { page: "masterclass" });
  };

  const handleClose = () => {
    if (!isSubmitting) {
      trackCustom("MCFormClose", { page: "masterclass", started: startedRef.current });
    }
    onClose();
  };

  const toggleCondition = (value: string) => {
    setConditions((prev) => {
      if (value === "None of these") return prev.includes(value) ? [] : [value];
      const next = prev.filter((c) => c !== "None of these");
      return next.includes(value)
        ? next.filter((c) => c !== value)
        : [...next, value];
    });
  };

  /** Clear a field's error the moment the person starts fixing it. */
  const clearError = (field: keyof FieldErrors) =>
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const digits = phone.replace(/\D/g, "");

    const found: FieldErrors = {};
    if (!chosen) found.session = "Please pick the date you want to join";
    if (!cleanName) found.name = "Please enter your name";
    else if (cleanName.length < 2) found.name = "That name looks too short";

    if (!digits) found.phone = "Please enter your WhatsApp number";
    else if (digits.length !== 10)
      found.phone = `Needs 10 digits — you've entered ${digits.length}`;

    if (!cleanEmail) found.email = "Please enter your email";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail))
      found.email = "That email doesn't look right";

    if (!goal) found.goal = "Please pick one so we can help you better";

    if (Object.keys(found).length > 0) {
      setErrors(found);
      trackCustom("MCFormError", { page: "masterclass", fields: Object.keys(found).join(",") });
      // Take them straight to the first thing that needs fixing.
      if (found.session && steps.includes("date")) {
        setStepIndex(steps.indexOf("date"));
        return;
      }
      if (found.goal) {
        setStepIndex(steps.indexOf("goal"));
        return;
      }
      const target = found.name ? nameRef.current : found.phone ? phoneRef.current : emailRef.current;
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => target?.focus(), 300);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    // Capture the lead first. Whether or not they go on to pay, the sales team
    // now has a name and a WhatsApp number — this is the whole point of asking
    // before the payment page rather than after it.
    try {
      await fetch("/api/webinar-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          phone: digits,
          goal,
          conditions,
          source: "masterclass-landing",
          webinarDate: chosen!.startsAt,
        }),
      });
    } catch {
      // Never strand a paying customer because the lead store hiccuped.
    }

    // Fire webhook directly from frontend — works in both local and production.
    // This ensures the automator receives the lead before the user hits payment.
    try {
      const now = new Date();
      const submitted_date = now.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      });
      const submitted_time = now.toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: "Asia/Kolkata",
      });

      await fetch(
        "https://svastha-automator-webhook-production.up.railway.app/api/webhooks/CKo-2kURHxxTwSetgm1n10",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            event: "masterclass_lead",
            source: "masterclass-landing",
            webinar_date: chosen!.startsAt,
            webinar_label: shortSessionLabel(chosen!),
            name: cleanName,
            email: cleanEmail,
            phone: digits,
            goal,
            conditions,
            paid: false,
            submitted_date,
            submitted_time,
          }),
        }
      );
    } catch {
      // Webhook failure must never block the user from paying.
    }

    // Advanced matching: keep email/phone on this device for the Purchase
    // event on the confirmation page, and send them with Lead/InitiateCheckout.
    saveMetaUserData({ name: cleanName, email: cleanEmail, phone: digits });
    applyMetaUserData();

    trackPixel("Lead", { content_name: "Master Class Registration" });
    trackPixel("InitiateCheckout", {
      value: PRICING.priceNumeric,
      currency: "INR",
    });

    // Same-tab navigation: window.open is blocked by mobile browsers often
    // enough that it silently loses registrations.
    rememberChosenSession(chosen!);
    window.location.href = buildRazorpayUrl({
      name: cleanName,
      email: cleanEmail,
      phone: digits,
      // Plain text for Razorpay notes / the Automator ("Wed, 16 Dec, 7:30 PM IST").
      classDate: shortSessionLabel(chosen!).replace(" · ", ", "),
    });
  };

  const fieldClass = (hasError: boolean) =>
    `w-full rounded-xl border-2 px-3.5 py-2.5 text-base text-gray-900 outline-none transition-colors ${hasError
      ? "border-red-400 bg-red-50 focus:border-red-500"
      : "border-gray-200 focus:border-emerald-500"
    }`;

  const ErrorText = ({ children }: { children: React.ReactNode }) => (
    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
      <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
      {children}
    </p>
  );

  const dayTime = chosen ? shortSessionLabel(chosen).split(" · ") : [];
  const goalLabel = goal ? GOAL_LABELS[goal] ?? goal : "";
  const optionClass = (picked: boolean, hasError?: boolean) =>
    `no-heartbeat w-full rounded-2xl border-2 text-left transition-all active:scale-[0.98] ${picked
      ? "border-emerald-500 bg-emerald-50 text-emerald-900 shadow-sm"
      : hasError
        ? "border-red-300 bg-red-50 text-gray-800"
        : "border-gray-200 bg-white text-gray-800 hover:border-emerald-300"
    }`;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="relative flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        {/* Header: always small, so the question fits on one phone screen */}
        <div className="border-b border-gray-100 px-5 pb-3 pt-4">
          <div className="flex items-center justify-between gap-3">
            {stepIndex > 0 ? (
              <button
                type="button"
                onClick={back}
                className="no-heartbeat inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-gray-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </button>
            ) : onBack ? (
              <button
                type="button"
                onClick={onBack}
                className="no-heartbeat inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-gray-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </button>
            ) : (
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
                Reserve your seat · {PRICING.price}
              </span>
            )}
            <button
              onClick={handleClose}
              className="text-gray-400 transition-colors hover:text-gray-900"
              aria-label="Close"
            >
              <X className="h-5 w-5" strokeWidth={2} />
            </button>
          </div>
          <p className="mt-2 text-sm font-semibold text-gray-900">
            {MASTERCLASS.name} <span className="font-normal text-gray-500">· {MASTERCLASS.nameLine}</span>
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <div className="flex flex-1 gap-1.5">
              {/* The choice screen before this form counts as step 1. */}
              {onBack && <span className="h-1.5 flex-1 rounded-full bg-emerald-500" />}
              {steps.map((s, i) => (
                <span
                  key={s}
                  className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${i <= stepIndex ? "bg-emerald-500" : "bg-gray-200"}`}
                />
              ))}
            </div>
            <span className="text-[11px] font-semibold text-gray-500">
              Step {stepIndex + 1 + (onBack ? 1 : 0)} of {steps.length + (onBack ? 1 : 0)}
            </span>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          onInput={markStarted}
          onClick={markStarted}
          noValidate
          className="flex-1 overflow-y-auto px-5 pb-5 pt-4"
        >
          <h3 className="mb-1 text-xl font-bold leading-snug text-gray-900">{STEP_TITLES[step]}</h3>

          {step === "date" && (
            <div key="date" className="animate-in fade-in slide-in-from-right-4 duration-300">
              <p className="mb-4 text-sm text-gray-500">
                {MASTERCLASS.durationLabel} · {MASTERCLASS.platformLabel} · {MASTERCLASS.languageLabel}
              </p>
              <div className="space-y-3">
                {sessions.map((option) => {
                  const [day, time] = shortSessionLabel(option).split(" · ");
                  const picked = option.startsAt === sessionIso;
                  return (
                    <button
                      key={option.startsAt}
                      type="button"
                      aria-pressed={picked}
                      onClick={() => {
                        setSessionIso(option.startsAt);
                        clearError("session");
                        setTimeout(next, 220);
                      }}
                      className={`${optionClass(picked, !!errors.session)} flex items-center gap-3 px-4 py-4`}
                    >
                      <CalendarDays className="h-6 w-6 flex-shrink-0 text-emerald-600" />
                      <span className="flex-1">
                        <span className="block text-base font-bold">{day}</span>
                        <span className="block text-sm text-gray-600">{time}</span>
                      </span>
                      <ArrowRight className="h-5 w-5 text-gray-400" />
                    </button>
                  );
                })}
              </div>
              {errors.session && <ErrorText>{errors.session}</ErrorText>}
              <p className="mt-4 text-center text-xs text-gray-500">
                Can't make it live? Pick any date — the recording comes to you.
              </p>
            </div>
          )}

          {step === "goal" && (
            <div key="goal" className="animate-in fade-in slide-in-from-right-4 duration-300">
              <p className="mb-4 text-sm text-gray-500">So Sumit's team can help you better.</p>
              <div className="grid grid-cols-2 gap-2.5">
                {GOALS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={goal === option}
                    onClick={() => {
                      setGoal(option);
                      clearError("goal");
                    }}
                    className={`${optionClass(goal === option, !!errors.goal)} px-3 py-3.5 text-center text-sm font-semibold`}
                  >
                    {GOAL_LABELS[option] ?? option}
                  </button>
                ))}
              </div>
              {errors.goal && <ErrorText>{errors.goal}</ErrorText>}

              <p className="mb-2 mt-5 text-xs font-semibold text-gray-700">
                Anything we should know about? <span className="font-normal text-gray-400">(optional)</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {CONDITION_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => toggleCondition(option)}
                    className={`no-heartbeat rounded-full border-2 px-3 py-1.5 text-xs font-medium transition-all ${conditions.includes(option)
                      ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                      : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                      }`}
                  >
                    {option}
                  </button>
                ))}
              </div>

              <Button
                type="button"
                onClick={() => {
                  if (!goal) {
                    setErrors({ goal: "Please pick one so we can help you better" });
                    trackCustom("MCFormError", { page: "masterclass", fields: "goal" });
                    return;
                  }
                  next();
                }}
                className="no-heartbeat mt-6 w-full rounded-full bg-gradient-to-r from-green-600 to-lime-500 py-6 text-base font-bold text-white shadow-lg hover:from-green-700 hover:to-lime-600"
              >
                Next <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          )}

          {step === "details" && (
            <div key="details" className="animate-in fade-in slide-in-from-right-4 duration-300 space-y-4">
              <div className="flex flex-wrap gap-1.5 pt-1">
                {chosen && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                    <Check className="h-3.5 w-3.5" /> {dayTime[0]} · {dayTime[1]}
                  </span>
                )}
                {goalLabel && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                    <Check className="h-3.5 w-3.5" /> {goalLabel}
                  </span>
                )}
              </div>

              <div>
                <label htmlFor="mc-name" className="mb-1.5 block text-xs font-semibold text-gray-700">
                  Your name
                </label>
                <input
                  id="mc-name"
                  ref={nameRef}
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearError("name");
                  }}
                  autoComplete="name"
                  enterKeyHint="next"
                  placeholder="Full name"
                  aria-invalid={!!errors.name}
                  className={fieldClass(!!errors.name)}
                />
                {errors.name && <ErrorText>{errors.name}</ErrorText>}
              </div>

              <div>
                <label htmlFor="mc-phone" className="mb-1.5 block text-xs font-semibold text-gray-700">
                  WhatsApp number <span className="font-normal text-gray-400">(Zoom link comes here)</span>
                </label>
                <div
                  className={`flex items-stretch overflow-hidden rounded-xl border-2 transition-colors ${errors.phone
                    ? "border-red-400 bg-red-50 focus-within:border-red-500"
                    : "border-gray-200 focus-within:border-emerald-500"
                    }`}
                >
                  <span
                    className={`flex items-center whitespace-nowrap border-r-2 px-3 text-base font-medium text-gray-600 ${errors.phone ? "border-red-400 bg-red-100/60" : "border-gray-200 bg-gray-50"
                      }`}
                  >
                    +91
                  </span>
                  <input
                    id="mc-phone"
                    ref={phoneRef}
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => {
                      setPhone(indiaMobile(e.target.value));
                      clearError("phone");
                    }}
                    autoComplete="tel-national"
                    enterKeyHint="next"
                    placeholder="10-digit number"
                    aria-invalid={!!errors.phone}
                    className="w-full bg-transparent px-3.5 py-2.5 text-base text-gray-900 outline-none"
                  />
                </div>
                {errors.phone && <ErrorText>{errors.phone}</ErrorText>}
              </div>

              <div>
                <label htmlFor="mc-email" className="mb-1.5 block text-xs font-semibold text-gray-700">
                  Email
                </label>
                <input
                  id="mc-email"
                  ref={emailRef}
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearError("email");
                  }}
                  autoComplete="email"
                  enterKeyHint="go"
                  placeholder="you@example.com"
                  aria-invalid={!!errors.email}
                  className={fieldClass(!!errors.email)}
                />
                {errors.email && <ErrorText>{errors.email}</ErrorText>}
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="no-heartbeat w-full rounded-full bg-gradient-to-r from-green-600 to-lime-500 py-6 text-base font-bold text-white shadow-lg transition-all hover:from-green-700 hover:to-lime-600 disabled:opacity-70"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Taking you to payment…
                  </span>
                ) : (
                  <>Pay {PRICING.price} &amp; Confirm My Seat</>
                )}
              </Button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-gray-500">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Secure payment via Razorpay. Your details carry over — no retyping.
              </p>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
