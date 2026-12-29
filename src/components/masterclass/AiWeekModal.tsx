import { useRef, useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { AI_WEEK, LEAD_SOURCES, MINI_TEST, MINI_WEEK_KEY, PERSONALIZED_VALUE_KEY } from "@/config/masterclass";
import { sendCrmLead, trackPixel } from "@/lib/crmLead";
import { applyMetaUserData, saveMetaUserData } from "@/lib/metaUserData";
import { openTestPayment, testNote } from "@/lib/miniWeekTest";
import { ErrorText, PhoneInput, fieldClass, validateEmail, validateName, validatePhone } from "./leadFormBits";
import { StepSheet, primaryButtonClass } from "./StepSheet";

/**
 * Last step of "Start now" with Mini (₹199, 1 week): details, then Razorpay. No goal question here: Mini asks it herself.
 * The number matters most: Mini knows a buyer by the number they call from.
 */
type Errors = { name?: string; phone?: string; email?: string; pay?: string };

export const AiWeekModal = ({ onClose, onBack }: { onClose: () => void; onBack: () => void }) => {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found: Errors = { name: validateName(name), phone: validatePhone(phone), email: validateEmail(email) };
    if (found.name || found.phone || found.email) {
      setErrors(found);
      (found.phone ? phoneRef : found.name ? nameRef : emailRef).current?.focus();
      return;
    }
    const person = { name: name.trim(), email: email.trim(), phone };
    try {
      // so the page after payment can say "call from your number ending 3210"
      sessionStorage.setItem(MINI_WEEK_KEY, JSON.stringify({ name: person.name, last4: phone.slice(-4) }));
    } catch {
      /* the page then says it in general words */
    }
    if (MINI_TEST) {
      setErrors({});
      setBusy(true);
      openTestPayment(person, () => setBusy(false)).catch(() => {
        setBusy(false);
        testNote("The test payment did not open. Please check your internet and try again.");
      });
      return;
    }
    if (!AI_WEEK.url) {
      window.location.href = "/start-with-mini"; // test copy: no payment page
      return;
    }
    setErrors({});
    setBusy(true);
    saveMetaUserData(person);
    applyMetaUserData();
    trackPixel("Lead", { content_name: "1 week with Mini, AI coach - start now" });
    trackPixel("InitiateCheckout", {
      value: AI_WEEK.priceNumeric,
      currency: "INR",
      content_name: "1 week with Mini, AI coach - start now",
    });
    try {
      localStorage.setItem(PERSONALIZED_VALUE_KEY, JSON.stringify({ value: AI_WEEK.priceNumeric, at: Date.now() }));
    } catch {
      /* Meta then gets the page's default value */
    }
    await sendCrmLead({
      ...person,
      source: LEAD_SOURCES.aiWeek,
      details: `Chose 1 week with Mini, Weight Loss AI Coach, start now (${AI_WEEK.price}) - sent to payment. Not paid yet: call to help.`,
      crmEvent: "checkout_abandoned",
      callDate: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      callTime: "",
    });
    // plan_1w_community fills the required "Plan" field on the Razorpay page: the app recognises the plan by it.
    const q = new URLSearchParams({
      name: person.name,
      email: person.email,
      mobile: phone,
      plan_1w_community: "1 Week with Mini, Weight Loss AI Coach",
    });
    window.location.href = `${AI_WEEK.url}${AI_WEEK.url.includes("?") ? "&" : "?"}${q.toString()}`;
  };

  return (
    <StepSheet
      step={3}
      total={3}
      title="Which number will you call Mini from?"
      onClose={onClose}
      onBack={onBack}
      footer={
        <>
          {errors.pay && <ErrorText>{errors.pay}</ErrorText>}
          <button type="submit" form="ai-week-form" disabled={busy} className={primaryButtonClass}>
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Taking you to payment…
              </>
            ) : (
              <>Pay {AI_WEEK.price} and start</>
            )}
          </button>
          <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[13px] text-gray-600">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Secure payment via Razorpay. GST included.
          </p>
        </>
      }
    >
      <form id="ai-week-form" onSubmit={submit} noValidate className="space-y-4">
        <PhoneInput
          id="aw-phone"
          ref={phoneRef}
          value={phone}
          onChange={(d) => {
            setPhone(d);
            setErrors((x) => ({ ...x, phone: undefined }));
          }}
          error={errors.phone}
        />
        <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 p-3">
          <img src="/start-now/mini-512.webp" alt="Mini, Weight Loss AI Coach" width={48} height={48} className="h-12 w-12 flex-shrink-0 rounded-full" />
          <p className="text-sm leading-snug text-gray-800">
            Mini knows you by this number. Give the one that has WhatsApp, and call her from it.
          </p>
        </div>
        <div>
          <label htmlFor="aw-name" className="mb-1.5 block text-xs font-semibold text-gray-700">
            Your name
          </label>
          <input
            id="aw-name"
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
          <label htmlFor="aw-email" className="mb-1.5 block text-xs font-semibold text-gray-700">
            Email
          </label>
          <input
            id="aw-email"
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
        <div className="border-t border-gray-200 pt-4">
          <p className="text-sm font-bold text-gray-900">Your week with Mini</p>
          <p className="mt-1 text-sm leading-snug text-gray-700">
            Onboarding day, then 7 full days. Diet plan with home food, live group yoga and recordings, fasting and weight tracker in
            the SVASTHA app, the Sunday meet with Sumit, and Mini on chat and calls.
          </p>
        </div>
      </form>
    </StepSheet>
  );
};
