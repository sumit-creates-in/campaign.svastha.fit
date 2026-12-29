import { useCallback, useEffect, useRef, useState } from "react";
import { MINI_TEST } from "@/config/masterclass";
import { tellAppAboutTestPayment, type TestState } from "@/lib/miniWeekTest";

/** The line on the hidden test pages. With `afterPayment` it also tells the app and says how that went. */
const SAYS: Record<TestState | "wait", string> = {
  wait: "TEST. Telling the app about your test payment…",
  paid: "TEST. No real money was taken. Your week is starting: call Mini now.",
  already: "TEST. Your week is already on. Call Mini.",
  not_tester: "TEST. This number is not on the test list. Please start again with your own number in the SVASTHA app.",
  no_details: "TEST. Your details did not come along. If you did not fill the form just now, please start again.",
  error: "TEST. The app did not answer.",
};

export const MiniTestBar = ({ afterPayment }: { afterPayment?: boolean }) => {
  const [state, setState] = useState<TestState | "wait">("wait");
  const asked = useRef(false);
  const ask = useCallback(() => {
    setState("wait");
    tellAppAboutTestPayment().then(setState);
  }, []);
  useEffect(() => {
    if (!MINI_TEST || !afterPayment || asked.current) return;
    asked.current = true;
    ask();
  }, [afterPayment, ask]);

  if (!MINI_TEST) return null;
  const bad = afterPayment && ["not_tester", "no_details", "error"].includes(state);
  return (
    <div role="status" className={`px-4 py-2 text-center text-sm font-semibold leading-snug text-white ${bad ? "bg-red-800" : "bg-amber-900"}`}>
      {afterPayment ? SAYS[state] : "TEST PAGE. No real money is taken. Tap Reserve seat, then Start now, then Sumit's Community."}
      {afterPayment && state === "error" && (
        <button type="button" onClick={ask} className="ml-2 min-h-11 px-2 font-bold underline underline-offset-4">
          Try again
        </button>
      )}
      {afterPayment && (state === "not_tester" || state === "no_details") && (
        <a href="/mini-week-test" className="ml-2 inline-block py-2 font-bold underline underline-offset-4">
          Start again
        </a>
      )}
    </div>
  );
};
