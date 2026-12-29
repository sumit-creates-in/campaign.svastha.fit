import { useRef, useState } from "react";
import { ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { LEAD_SOURCES, PERSONALIZED_VALUE_KEY, SHOW_COACH_CHOICE, START_WEEK } from "@/config/masterclass";
import { sendCrmLead, trackCustom, trackPixel } from "@/lib/crmLead";
import { applyMetaUserData, saveMetaUserData } from "@/lib/metaUserData";
import { ErrorText, PhoneInput, fieldClass, validateEmail, validateName, validatePhone } from "./leadFormBits";
import { StepSheet, primaryButtonClass } from "./StepSheet";

/**
 * Steps 2 and 3 of "Start right away" (₹399, 1 week with a dietitian): goal, then details,
 * then Razorpay. The lead goes to the CRM before payment, so the team can help anyone who stops.
 */
const GOALS: { value: string; label: string }[] = [
  { value: "Lose 5–10 kg", label: "Lose 5–10 kg" },
  { value: "Lose 10–20 kg", label: "Lose 10–20 kg" },
  { value: "Lose 20 kg or more", label: "Lose 20 kg or more" },
  // Saved value is the one the CRM knows; the page never uses cure words.
  { value: "Reverse a health condition", label: "Feel healthier and more energetic" },
];

type Errors = { name?: string; phone?: string; email?: string; pay?: string };

export const StartWeekModal = ({ onClose, onBack }: { onClose: () => void; onBack: () => void }) => {
  const [step, setStep] = useState<2 | 3>(2);
  const [goal, setGoal] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const pickGoal = (value: string) => {
    setGoal(value);
    trackCustom("MCFormStep", { page: "masterclass", step: "week-details" });
    setTimeout(() => {
      setStep(3);
      setTimeout(() => nameRef.current?.focus(), 250);
    }, 220);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found: Errors = { name: validateName(name), phone: validatePhone(phone), email: validateEmail(email) };
    if (found.name || found.phone || found.email) {
      setErrors(found);
      (found.name ? nameRef : found.phone ? phoneRef : emailRef).current?.focus();
      return;
    }
    if (!START_WEEK.url) {
      setErrors({ pay: "Preview only: the payment page is not connected yet." });
      return;
    }
    setErrors({});
    setBusy(true);

    const person = { name: name.trim(), email: email.trim(), phone };
    saveMetaUserData(person);
    applyMetaUserData();
    trackPixel("Lead", { content_name: "1 week with a dietitian - start now" });
    trackPixel("InitiateCheckout", {
      value: START_WEEK.priceNumeric,
      currency: "INR",
      content_name: "1 week with a dietitian - start now",
    });
    try {
      localStorage.setItem(PERSONALIZED_VALUE_KEY, JSON.stringify({ value: START_WEEK.priceNumeric, at: Date.now() }));
    } catch {
      /* Meta then gets the page's default value */
    }
    await sendCrmLead({
      ...person,
      source: LEAD_SOURCES.startWeek,
      details: `Chose 1 week with a dietitian, start now (${START_WEEK.price}) - sent to payment. Goal: ${goal}. Not paid yet: call to help.`,
      // Awaiting Payment with a call in 1 hour; the CRM closes it by itself when they pay.
      crmEvent: "checkout_abandoned",
      callDate: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      callTime: "",
    });

    // plan_1w_dietitian fills the required "Plan" field on the Razorpay page: the app and the Automator
    // recognise the ₹399 week by it (never by the amount).
    const q = new URLSearchParams({
      name: person.name,
      email: person.email,
      mobile: phone,
      plan_1w_dietitian: "1 Week with Dietitian",
    });
    if (import.meta.env.DEV) {
      window.location.href = "/start-week-confirmed"; // test copy: no payment page
      return;
    }
    window.location.href = `${START_WEEK.url}${START_WEEK.url.includes("?") ? "&" : "?"}${q.toString()}`;
  };

  // with the coach choice in front of it, this form is steps 3 and 4
  const more = SHOW_COACH_CHOICE ? 1 : 0;
  if (step === 2) {
    return (
      <StepSheet step={2 + more} total={3 + more} title="What is your goal?" onClose={onClose} onBack={onBack}>
        <div className="space-y-2.5">
          {GOALS.map((g) => (
            <button
              key={g.value}
              type="button"
              aria-pressed={goal === g.value}
              onClick={() => pickGoal(g.value)}
              className={`no-heartbeat flex w-full items-center justify-between rounded-2xl border-2 px-4 py-4 text-left text-base font-semibold transition-all active:scale-[0.98] ${
                goal === g.value
                  ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                  : "border-gray-200 bg-white text-gray-800 hover:border-emerald-300"
              }`}
            >
              {g.label} <ArrowRight className="h-5 w-5 text-gray-400" />
            </button>
          ))}
        </div>
      </StepSheet>
    );
  }

  return (
    <StepSheet
      step={3 + more}
      total={3 + more}
      title="Where should your dietitian call you?"
      onClose={onClose}
      onBack={() => setStep(2)}
      footer={
        <>
          {errors.pay && <ErrorText>{errors.pay}</ErrorText>}
          <button type="submit" form="start-week-form" disabled={busy} className={primaryButtonClass}>
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Taking you to payment…
              </>
            ) : (
              <>Pay {START_WEEK.price} and start</>
            )}
          </button>
          <p className="mt-2.5 flex items-center justify-center gap-1.5 text-xs text-gray-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Secure payment via Razorpay. GST included.
          </p>
        </>
      }
    >
      <form id="start-week-form" onSubmit={submit} noValidate className="space-y-4">
        <div>
          <label htmlFor="sw-name" className="mb-1.5 block text-xs font-semibold text-gray-700">
            Your name
          </label>
          <input
            id="sw-name"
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
        <PhoneInput
          id="sw-phone"
          ref={phoneRef}
          value={phone}
          onChange={(d) => {
            setPhone(d);
            setErrors((x) => ({ ...x, phone: undefined }));
          }}
          error={errors.phone}
          hint="After payment you get a link here to pick your call time."
        />
        <div>
          <label htmlFor="sw-email" className="mb-1.5 block text-xs font-semibold text-gray-700">
            Email
          </label>
          <input
            id="sw-email"
            ref={emailRef}
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setErrors((x) => ({ ...x, email: undefined }));
            }}
            autoComplete="email"
            placeholder="you@example.com"
            className={fieldClass(!!errors.email)}
          />
          {errors.email && <ErrorText>{errors.email}</ErrorText>}
        </div>
      </form>
    </StepSheet>
  );
};
