import type { Plugin } from "vite";

/**
 * Local test copy only (`apply: "serve"`, never in a build): nothing leaves this computer. Meta gets no events, no lead or
 * sign-up is sent, no payment page opens. A line at the top of the page says so.
 */
const script = `(() => {
  const away = (u) => {
    try {
      const x = new URL(u, location.href);
      return /^https?:$/.test(x.protocol) && x.host !== location.host;
    } catch {
      return false;
    }
  };
  const api = (u) => new URL(u, location.href).pathname.startsWith("/api/");
  window.fbq = window._fbq = () => {};
  navigator.sendBeacon = () => true;
  const real = window.fetch.bind(window);
  window.fetch = (r, o) => {
    const u = String((r && r.url) || r);
    if (!away(u) && !api(u)) return real(r, o);
    return Promise.resolve(new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } }));
  };
  const note = (t) => {
    const b = document.getElementById("test-copy");
    if (b) b.textContent = t;
  };
  if (window.navigation) {
    navigation.addEventListener("navigate", (e) => {
      if (!e.cancelable || !away(e.destination.url)) return;
      e.preventDefault();
      note("TEST COPY: here the payment page would open");
    });
  }
  addEventListener("DOMContentLoaded", () => {
    const b = document.createElement("div");
    b.id = "test-copy";
    b.textContent = "TEST COPY: nothing is sent, no payment";
    b.style.cssText =
      "position:fixed;left:0;top:0;z-index:99;background:#7c2d12;color:#fff;font:600 13px/1 sans-serif;padding:7px 10px;border-bottom-right-radius:8px;pointer-events:none";
    document.body.append(b);
  });
})();`;

export const testCopy: Plugin = {
  name: "test-copy-sends-nothing",
  apply: "serve",
  transformIndexHtml: () => [{ tag: "script", injectTo: "head-prepend", children: script }],
};
