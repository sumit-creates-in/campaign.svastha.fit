import { useEffect, useRef } from "react";

/**
 * The phone's own Back button goes one step back inside a popup, never off the page (Sumit, 29 Dec 2026: "they can always
 * come back"). One history entry per step: opening a step adds one, the popup's Back and Close buttons take them away again.
 * `before` says which step comes before each one; a step that is not listed closes the popup.
 */
export function useBackSteps<T extends string>(now: T | null, go: (to: T | null) => void, before: Partial<Record<T, T>>, on = true) {
  const depth = useRef(0);
  const own = useRef(0); // popstate events caused by this hook itself
  const nowRef = useRef(now);
  nowRef.current = now;

  useEffect(() => {
    if (!on) return;
    // came back from the payment page or reloaded: the popup is closed, so its old entries go too
    const left = Number(window.history.state?.popup ?? 0);
    if (left > 0 && depth.current === 0) {
      own.current += 1;
      window.history.go(-left);
    }

    const onPop = (e: PopStateEvent) => {
      if (own.current > 0) {
        own.current -= 1;
        return;
      }
      const to = Number(e.state?.popup ?? 0);
      if (to >= depth.current) return;
      let next = nowRef.current;
      for (let i = depth.current; i > to; i--) next = next ? (before[next] ?? null) : null;
      depth.current = to;
      go(next);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
    // the step list and the setter never change while the page is open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!on) return;
    let want = 0;
    for (let s = now; s; s = before[s] ?? null) want += 1;
    while (depth.current < want) {
      depth.current += 1;
      window.history.pushState({ ...window.history.state, popup: depth.current }, "");
    }
    if (depth.current > want) {
      const extra = depth.current - want;
      depth.current = want;
      own.current += 1;
      window.history.go(-extra);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now]);
}
