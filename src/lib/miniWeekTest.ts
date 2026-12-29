/**
 * The hidden test of "1 week with Mini" (config/masterclass.ts, MINI_TEST). After the pretend payment the app is told, as Razorpay
 * tells it about a real one. The app only does something for the test person's own number.
 */
import { AI_WEEK, MINI_TEST_KEY } from "@/config/masterclass";

const KEY = "svastha_mini_week_test";
const APP = "https://swcubveqtvjhqwawgcks.supabase.co/functions/v1/mini-week-test";

export interface TestPerson {
  name: string;
  email: string;
  phone: string;
}
export type TestState = "paid" | "already" | "not_tester" | "error" | "no_details";

/** This phone's browser only, and only until the pretend payment was passed on (then just "done"). */
export function saveTestPerson(p: TestPerson) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* the page after payment then asks to start again */
  }
}

export async function tellAppAboutTestPayment(): Promise<TestState> {
  let p: TestPerson | "done";
  try {
    p = JSON.parse(localStorage.getItem(KEY) ?? "");
  } catch {
    return "no_details";
  }
  if (p === "done") return "already"; // the page was opened again after the payment
  try {
    const r = await fetch(APP, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
    const state = ((await r.json()) as { state?: TestState }).state ?? "error";
    if (state === "paid" || state === "already") localStorage.setItem(KEY, JSON.stringify("done"));
    return state;
  } catch {
    return "error";
  }
}

const CHECKOUT = "https://checkout.razorpay.com/v1/checkout.js";
type Checkout = new (options: Record<string, unknown>) => { open: () => void };

/** Razorpay's own window in TEST mode, bank only, so that nobody types a real card or UPI ID. `closed` = he shut it without paying. */
export async function openTestPayment(p: TestPerson, closed: () => void) {
  saveTestPerson(p);
  const w = window as unknown as { Razorpay?: Checkout };
  if (!w.Razorpay) {
    await new Promise<void>((ok, bad) => {
      const s = document.createElement("script");
      s.src = CHECKOUT;
      s.onload = () => ok();
      s.onerror = () => bad(new Error("checkout"));
      document.head.appendChild(s);
    });
  }
  new w.Razorpay!({
    key: MINI_TEST_KEY,
    amount: AI_WEEK.priceNumeric * 100,
    currency: "INR",
    name: "SVASTHA",
    description: "TEST: Sumit's Community, 1 week. No real money.",
    prefill: { name: p.name, email: p.email, contact: `+91${p.phone}` },
    method: { netbanking: true, card: false, upi: false, wallet: false, emi: false, paylater: false },
    theme: { color: "#047857" },
    modal: { ondismiss: closed },
    // full page instead of a second window (WhatsApp's browser blocks those); the app's function sends him on to /mini-week-test/start
    redirect: true,
    callback_url: `${APP}${window.location.hostname === "localhost" ? "?to=local" : ""}`,
  }).open();
}

/** A short notice above everything, 5 seconds (the site's style sheet hides the usual toasts). */
export function testNote(text: string) {
  const box = document.createElement("div");
  box.setAttribute("role", "status");
  box.textContent = text;
  box.className = "fixed left-1/2 top-4 z-[100] w-[90%] max-w-sm -translate-x-1/2 rounded-xl bg-gray-900 px-4 py-3 text-center text-base font-semibold text-white shadow-xl";
  document.body.appendChild(box);
  window.setTimeout(() => box.remove(), 5000);
}
