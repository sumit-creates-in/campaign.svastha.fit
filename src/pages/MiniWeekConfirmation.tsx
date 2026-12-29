import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, MessageCircle, Mic, Phone, PhoneCall, Sunrise, Video } from "lucide-react";
import { MiniTestBar } from "@/components/masterclass/MiniTestBar";
import { AI_WEEK, MINI, MINI_WEEK_KEY } from "@/config/masterclass";
import { SUPPORT_WHATSAPP } from "@/config/twelveWeekOffer";
import { useMeta } from "@/hooks/useMeta";
import { trackPurchaseOnce } from "@/lib/trackPurchase";

/**
 * /start-with-mini: Razorpay redirects here after "Start now" in Sumit's Community (₹199, 1 week, with Mini). One job: call Mini, now.
 * Nothing on the public site leads here yet. /mini-week-test/start is the same page for the hidden test (MiniTestBar).
 * Purchase is sent from here only: keep the Meta Pixel box on that Razorpay page empty, or sales count twice.
 * What the page promises must match the app: Sumit's Community for one week (svastha-app supabase/mini-week), two calls (svastha-app ai-coach/twoCalls.ts), the plan by WhatsApp in between,
 * Day 1 = the day after the plan opens. Mini cannot ring a normal phone number herself, so step 3 says "call her again".
 */
type Lang = "en" | "hi";

const MINI_FACE = "/start-now/mini-512.webp";
const APP_LINK = "https://svastha.fit/download";

/** A small phone screen, drawn, so the picture stays sharp and weighs nothing. */
const Screen = ({ dark, children }: { dark?: boolean; children: ReactNode }) => (
  <div
    aria-hidden="true"
    className={`relative h-[172px] w-[104px] flex-shrink-0 overflow-hidden rounded-[18px] border-[5px] border-gray-900 ${dark ? "bg-gray-900 text-white" : "bg-[#efe7dd]"}`}
  >
    {children}
  </div>
);

const Face = ({ size }: { size: string }) => (
  <img src={MINI_FACE} alt="" width={96} height={96} className={`rounded-full object-cover ${size}`} />
);

const CallScreen = ({ line, again }: { line: string; again?: boolean }) => (
  <Screen dark>
    <div className="flex h-full flex-col items-center px-1.5 pb-3 pt-4">
      <Face size="h-14 w-14" />
      <p className="mt-1.5 text-sm font-bold leading-tight">Mini</p>
      <p className="text-center text-xs leading-tight text-gray-300">{line}</p>
      <span className={`mt-auto flex h-9 w-9 items-center justify-center rounded-full ${again ? "bg-emerald-600" : "bg-red-600"}`}>
        <Phone className={`h-4 w-4 ${again ? "" : "rotate-[135deg]"}`} fill="currentColor" strokeWidth={0} />
      </span>
    </div>
  </Screen>
);

const ChatScreen = ({ bubble, link, mine }: { bubble: string; link?: string; mine?: string }) => (
  <Screen>
    <div className="flex items-center gap-1.5 bg-[#075e54] px-1.5 py-1.5 text-white">
      <Face size="h-6 w-6" />
      <span className="text-xs font-bold">Mini</span>
    </div>
    <div className="space-y-1.5 p-1.5">
      {mine && <p className="ml-auto w-fit max-w-[80px] rounded-lg bg-[#d9fdd3] px-1.5 py-1 text-xs leading-snug text-gray-900">{mine}</p>}
      <div className="rounded-lg bg-white px-1.5 py-1 text-xs leading-snug text-gray-900">
        {bubble}
        {link && <span className="mt-1 block border-t border-gray-200 pt-1 text-center font-bold text-[#027eb5]">{link}</span>}
      </div>
    </div>
  </Screen>
);

const COPY = {
  en: {
    title: "Payment received. Call Mini now!",
    hello: (n: string) => `Welcome to Sumit's Community${n ? `, ${n}` : ""}. Mini, your personal weight loss AI coach, is waiting for your call.`,
    call: "Call Mini now",
    from: (d: string) => (d ? `Call from your number ending ${d}. Mini knows you by it.` : "Call from the number you paid with. Mini knows you by it."),
    scan: "On a computer? Point your phone's camera at this square to call Mini.",
    or: "Can't talk right now?",
    chat: "Start on WhatsApp",
    chatNote: "The message is already written. Just press send.",
    next: "What happens next",
    steps: [
      {
        title: "Mini gets to know you",
        text: "She asks about your food, your day and your health. Speak Hindi, English or your own language.",
        time: "About 10 minutes",
      },
      { title: "Your plan comes on WhatsApp", text: "After the call, send Mini a “Hi” on WhatsApp. She sends you your diet plan there, made with home food.", time: "A few minutes after the call" },
      { title: "Call Mini once more", text: "She goes through the plan with you and changes what does not suit you.", time: "When you have read it, about 10 minutes" },
      { title: "Start the next morning", text: "Follow your plan for 7 days. Tell Mini about any meal, craving or question.", time: "Your 7 full days begin then" },
    ],
    sumitTitle: "Your week with Sumit",
    sumit: [
      ["Join the SVASTHA Community WhatsApp group", "Mini sends you the link. Send your request there, our team lets you in within 24 hours. You get Sumit's voice notes, morning and evening."],
      ["Come to the live session on Sunday, 12 PM", "Sumit is live and answers questions. In the SVASTHA app: Menu, Group Classes, Sunday. The group reminds you too."],
    ],
    allTitle: "All this is open for you",
    allNote: "Today is your onboarding day: you can already use everything.",
    all: ["Your personalised diet plan", "Mini on chat and calls", "Live group yoga classes", "Class recordings", "Fasting tracker", "Weight tracker"],
    app: "Open the SVASTHA app",
    appNote: "Log in with the same number. Mini also sends you the link.",
    pic: { talking: "00:42", plan: "Your diet plan is ready", open: "Open plan", again: "Call again", meal: "What can I eat at a wedding?", answer: "Salad and paneer first." },
    helpTitle: "If something does not work",
    help: [
      ["Mini does not find your payment", "Call from the same number you wrote on the payment page. Just paid? Try again after 5 minutes."],
      ["The line is busy", "Try again after 5 minutes, or start on WhatsApp."],
      ["No plan 30 minutes after the call", "Write to Mini on WhatsApp: “Please send my plan”."],
    ],
    person: "Want to talk to a person?",
    personLink: "Message our team on WhatsApp",
    hours: "10 am to 7 pm",
  },
  hi: {
    title: "पेमेंट मिल गया। अब Mini को कॉल करें!",
    hello: (n: string) => `${n ? `${n} जी, ` : ""}Sumit's Community में आपका स्वागत है। आपकी पर्सनल वेट लॉस AI कोच Mini आपके कॉल का इंतज़ार कर रही है।`,
    call: "Mini को अभी कॉल करें",
    from: (d: string) => (d ? `अपने उसी नंबर से कॉल करें जिसके आख़िर में ${d} है। Mini आपको उसी से पहचानती है।` : "उसी नंबर से कॉल करें जो आपने पेमेंट में लिखा था। Mini आपको उसी से पहचानती है।"),
    scan: "कंप्यूटर पर हैं? फ़ोन का कैमरा इस चौकोर निशान पर रखें और Mini को कॉल करें।",
    or: "अभी बात नहीं कर सकते?",
    chat: "WhatsApp पर शुरू करें",
    chatNote: "मैसेज पहले से लिखा है। बस भेज दीजिए।",
    next: "अब आगे क्या होगा",
    steps: [
      { title: "Mini आपको जानेगी", text: "वह आपके खाने, दिन और सेहत के बारे में पूछेगी। हिंदी, English या अपनी भाषा में बात करें।", time: "लगभग 10 मिनट" },
      { title: "आपका प्लान WhatsApp पर आएगा", text: "कॉल के बाद Mini को WhatsApp पर “Hi” भेजें। वह वहीं घर के खाने वाला आपका डाइट प्लान भेजेगी।", time: "कॉल के कुछ मिनट बाद" },
      { title: "Mini को एक बार और कॉल करें", text: "वह आपके साथ पूरा प्लान देखेगी और जो पसंद न हो, उसे बदल देगी।", time: "प्लान पढ़ने के बाद, लगभग 10 मिनट" },
      { title: "अगली सुबह से शुरू करें", text: "7 दिन अपना प्लान अपनाएँ। खाने का कोई भी सवाल हो, Mini से पूछें।", time: "आपके पूरे 7 दिन तभी से गिने जाएँगे" },
    ],
    sumitTitle: "सुमित सर के साथ आपका हफ़्ता",
    sumit: [
      ["SVASTHA Community WhatsApp ग्रुप से जुड़ें", "Mini आपको लिंक भेजती है। वहाँ रिक्वेस्ट भेजें, हमारी टीम 24 घंटे में आपको जोड़ देती है। ग्रुप में सुबह और शाम सुमित सर के वॉइस नोट आते हैं।"],
      ["रविवार दोपहर 12 बजे लाइव सेशन में आएँ", "सुमित सर लाइव होते हैं और सवालों के जवाब देते हैं। SVASTHA ऐप में: Menu, Group Classes, Sunday। ग्रुप में भी याद दिलाया जाता है।"],
    ],
    allTitle: "यह सब आपके लिए खुला है",
    allNote: "आज आपका शुरुआती दिन है: आप अभी से सब कुछ इस्तेमाल कर सकते हैं।",
    all: ["आपका अपना डाइट प्लान", "चैट और कॉल पर Mini", "लाइव ग्रुप योग क्लास", "क्लास की रिकॉर्डिंग", "फ़ास्टिंग ट्रैकर", "वज़न ट्रैकर"],
    app: "SVASTHA ऐप खोलें",
    appNote: "उसी नंबर से लॉगिन करें। Mini भी आपको लिंक भेजती है।",
    pic: { talking: "00:42", plan: "आपका डाइट प्लान तैयार है", open: "प्लान खोलें", again: "फिर कॉल करें", meal: "शादी में क्या खाऊँ?", answer: "पहले सलाद और पनीर लीजिए।" },
    helpTitle: "कोई दिक्कत आए तो",
    help: [
      ["Mini को आपका पेमेंट न मिले", "उसी नंबर से कॉल करें जो पेमेंट में लिखा था। अभी-अभी पेमेंट किया है? 5 मिनट बाद फिर कॉल करें।"],
      ["लाइन व्यस्त हो", "5 मिनट बाद फिर कॉल करें, या WhatsApp पर शुरू करें।"],
      ["कॉल के 30 मिनट बाद भी प्लान न आए", "Mini को WhatsApp पर लिखें: “मेरा प्लान भेज दीजिए”।"],
    ],
    person: "किसी इंसान से बात करनी है?",
    personLink: "हमारी टीम को WhatsApp करें",
    hours: "सुबह 10 से शाम 7 बजे",
  },
} as const;

function buyer(): { name: string; last4: string } {
  try {
    const b = JSON.parse(sessionStorage.getItem(MINI_WEEK_KEY) ?? "{}");
    return { name: String(b.name ?? "").split(" ")[0].slice(0, 20), last4: /^\d{4}$/.test(b.last4) ? b.last4 : "" };
  } catch {
    return { name: "", last4: "" };
  }
}

const MiniWeekConfirmation = () => {
  const [lang, setLang] = useState<Lang>(() => (navigator.language?.toLowerCase().startsWith("hi") ? "hi" : "en"));
  const [who] = useState(buyer);
  const [away, setAway] = useState(false); // the big call button is off the screen
  const callRef = useRef<HTMLAnchorElement>(null);
  const t = COPY[lang];
  const hi = lang === "hi";

  useEffect(() => {
    window.scrollTo(0, 0);
    trackPurchaseOnce("svastha_ai_week_purchase", AI_WEEK.priceNumeric, "Sumit's Community, 1 week - start now");
    if (!callRef.current || typeof IntersectionObserver === "undefined") return;
    const seen = new IntersectionObserver(([e]) => setAway(!e.isIntersecting));
    seen.observe(callRef.current);
    return () => seen.disconnect();
  }, []);

  useMeta({
    title: "Payment received: call Mini now | Svastha",
    description: "Your week in Sumit's Community is on. Call Mini, your weight loss AI coach, to get your plan.",
  });

  const pictures = [
    <CallScreen key="1" line={t.pic.talking} />,
    <ChatScreen key="2" bubble={t.pic.plan} link={t.pic.open} />,
    <CallScreen key="3" line={t.pic.again} again />,
    <ChatScreen key="4" mine={t.pic.meal} bubble={t.pic.answer} />,
  ];

  return (
    <>
    <MiniTestBar afterPayment />
    <div lang={lang} className={`min-h-screen bg-gradient-to-b from-emerald-50 to-white px-5 pb-28 pt-5 md:pb-16 md:pt-10 ${hi ? "leading-[1.7]" : "leading-relaxed"}`}>
      <div className="mx-auto max-w-2xl">
        <div className="flex justify-end">
          <div className="flex rounded-full border border-emerald-200 bg-white p-1" role="group" aria-label="Language">
            {(["en", "hi"] as const).map((l) => (
              <button
                key={l}
                type="button"
                lang={l}
                aria-pressed={lang === l}
                onClick={() => setLang(l)}
                className={`no-heartbeat min-h-11 rounded-full px-4 text-sm font-semibold ${lang === l ? "bg-emerald-700 text-white" : "text-gray-700"}`}
              >
                {l === "en" ? "English" : "हिंदी"}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 text-center">
          <img src={MINI_FACE} alt="Mini, your personal weight loss AI coach" width={112} height={112} className="mx-auto h-28 w-28 rounded-full border-4 border-white shadow-md" />
          <h1 className={`mt-4 text-[26px] font-extrabold text-gray-950 md:text-4xl ${hi ? "leading-[1.4]" : "leading-tight"}`}>{t.title}</h1>
          <p className="mx-auto mt-2 max-w-lg text-base text-gray-700">{t.hello(who.name)}</p>
        </div>

        <div className="mt-5 rounded-3xl border-2 border-emerald-200 bg-white p-5 text-center">
          <a
            ref={callRef}
            href={MINI.tel}
            className="flex min-h-16 w-full items-center justify-center gap-3 rounded-full bg-emerald-700 px-4 py-3 text-white shadow-lg hover:bg-emerald-800"
          >
            <PhoneCall className="h-6 w-6 flex-shrink-0" />
            <span className="text-left">
              <span className={`block text-lg font-bold ${hi ? "leading-snug" : "leading-tight"}`}>{t.call}</span>
              <span className="block text-base font-semibold leading-tight">{MINI.number}</span>
            </span>
          </a>
          <p className="mt-3 text-[15px] font-medium text-gray-900">{t.from(who.last4)}</p>
          <div className="mt-4 hidden items-center gap-4 rounded-2xl bg-emerald-50 p-3 text-left md:flex">
            <img src="/start-now/call-mini-qr.svg" alt={`QR code to call ${MINI.number}`} width={96} height={96} className="h-24 w-24 flex-shrink-0 rounded-lg bg-white" />
            <p className="text-sm text-gray-800">{t.scan}</p>
          </div>

          <div className="mt-5 border-t border-gray-200 pt-4">
            <p className="text-base font-semibold text-gray-900">{t.or}</p>
            <a
              href={MINI.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2.5 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full border-2 border-emerald-700 bg-white px-5 text-base font-bold text-emerald-800 hover:bg-emerald-50"
            >
              <MessageCircle className="h-5 w-5" /> {t.chat}
            </a>
            <p className="mt-2 text-sm text-gray-700">{t.chatNote}</p>
          </div>
        </div>

        <h2 className={`mt-10 text-2xl font-extrabold text-gray-950 ${hi ? "leading-[1.4]" : "leading-tight"}`}>{t.next}</h2>
        <ol className="mt-4 divide-y divide-emerald-100">
          {t.steps.map((s, i) => (
            <li key={s.title} className="flex items-center gap-5 py-5">
              {pictures[i]}
              <div className="min-w-0">
                <p className={`text-lg font-bold text-gray-950 ${hi ? "leading-[1.4]" : "leading-snug"}`}>
                  {i + 1}. {s.title}
                </p>
                <p className="mt-1.5 text-[15px] text-gray-700">{s.text}</p>
                <p className="mt-2 flex items-start gap-1.5 text-sm font-semibold leading-snug text-emerald-800">
                  {i === 3 && <Sunrise className="h-4 w-4 flex-shrink-0" />}
                  {s.time}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-6 flex items-center gap-3.5">
          <img src="/start-now/sumit.webp" alt="Sumit Sharma" width={64} height={64} className="h-16 w-16 flex-shrink-0 rounded-full object-cover" />
          <h2 className={`text-2xl font-extrabold text-gray-950 ${hi ? "leading-[1.4]" : "leading-tight"}`}>{t.sumitTitle}</h2>
        </div>
        <ul className="mt-4 space-y-4">
          {t.sumit.map(([title, text], i) => {
            const Icon = i ? Video : Mic;
            return (
              <li key={title} className="flex gap-3">
                <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className={`text-base font-bold text-gray-950 ${hi ? "leading-[1.5]" : "leading-snug"}`}>{title}</p>
                  <p className="mt-1 text-[15px] text-gray-700">{text}</p>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-8 rounded-3xl bg-emerald-50 p-5">
          <h2 className={`text-xl font-extrabold text-gray-950 ${hi ? "leading-[1.4]" : "leading-tight"}`}>{t.allTitle}</h2>
          <p className="mt-1.5 text-[15px] text-gray-700">{t.allNote}</p>
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {t.all.map((x) => (
              <li key={x} className="flex gap-2 text-base leading-snug text-gray-900">
                <Check className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-700" strokeWidth={3} />
                <span>{x}</span>
              </li>
            ))}
          </ul>
          <a
            href={APP_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 flex min-h-[52px] w-full items-center justify-center rounded-full border-2 border-emerald-700 bg-white px-5 text-base font-bold text-emerald-800 hover:bg-emerald-50 md:w-fit"
          >
            {t.app}
          </a>
          <p className="mt-2 text-sm text-gray-700">{t.appNote}</p>
        </div>

        <h2 className={`mt-8 text-xl font-extrabold text-gray-950 ${hi ? "leading-[1.4]" : "leading-tight"}`}>{t.helpTitle}</h2>
        <dl className="mt-3 space-y-4">
          {t.help.map(([q, a]) => (
            <div key={q}>
              <dt className="text-base font-semibold text-gray-950">{q}</dt>
              <dd className="mt-0.5 text-[15px] text-gray-700">{a}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-8 text-base text-gray-800">
          {t.person}{" "}
          <a href={`https://wa.me/${SUPPORT_WHATSAPP}`} className="font-semibold text-emerald-800 underline underline-offset-4">
            {t.personLink}
          </a>{" "}
          ({t.hours})
        </p>
      </div>

      {/* on a phone the call button stays in reach while they read the steps */}
      <div className={`fixed inset-x-0 bottom-0 border-t border-gray-200 bg-white p-3 md:hidden ${away ? "" : "hidden"}`}>
        <a href={MINI.tel} className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-emerald-700 text-base font-bold text-white">
          <PhoneCall className="h-5 w-5" /> {t.call}
        </a>
      </div>
    </div>
    </>
  );
};

export default MiniWeekConfirmation;
