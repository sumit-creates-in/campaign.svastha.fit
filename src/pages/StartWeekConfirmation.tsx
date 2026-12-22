import { useEffect } from "react";
import { CalendarCheck, CheckCircle2, MessageCircle, PhoneCall, Salad } from "lucide-react";
import { START_WEEK, openSessions } from "@/config/masterclass";
import { SUPPORT_WHATSAPP } from "@/config/twelveWeekOffer";
import { useMeta } from "@/hooks/useMeta";
import { trackPurchaseOnce } from "@/lib/trackPurchase";

/**
 * /start-week-confirmed: Razorpay redirects here after "Start right away" (₹399, 1 week with a dietitian).
 * The app sends the "pick your call time" link on WhatsApp by itself (the payment's plan_1w_dietitian field).
 * Purchase is sent from here only: keep the Meta Pixel box on that Razorpay page empty, or sales count twice.
 */
const STEPS = [
  {
    icon: CalendarCheck,
    title: "Pick your call time",
    text: "We are sending you a link on WhatsApp. Open it, choose your start date and a time for your first call.",
  },
  {
    icon: PhoneCall,
    title: "Talk to your dietitian",
    text: "She will ask about your food, your day and your health, and answer your questions.",
  },
  {
    icon: Salad,
    title: "Start your week",
    text: "You get a 1-week diet plan made for you, with home food, and live group yoga classes.",
  },
];

const StartWeekConfirmation = () => {
  // The ₹399 week includes a seat in the next Master Class (Sumit, 22 Dec 2026); hidden when no date is open.
  const [masterClass] = openSessions();
  useEffect(() => {
    window.scrollTo(0, 0);
    trackPurchaseOnce("svastha_start_week_purchase", START_WEEK.priceNumeric, "1 week with a dietitian - start now");
  }, []);

  useMeta({
    title: "Payment received: 1 week with your dietitian | Svastha",
    description: "Your 1 week with a dietitian is confirmed. Pick your call time from the link on WhatsApp.",
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-white px-5 py-12">
      <div className="mx-auto max-w-xl text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-600" strokeWidth={2} />
        <h1 className="mt-5 text-3xl font-extrabold leading-tight text-gray-950 md:text-4xl">
          Payment received. Your week is booked!
        </h1>
        <p className="mt-3 text-base leading-relaxed text-gray-600 md:text-lg">
          Next, <strong>check your WhatsApp</strong> for the link to pick your call time.
        </p>

        <ol className="mt-8 space-y-4 text-left">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-4 rounded-2xl border-2 border-emerald-100 bg-white p-5">
              <s.icon className="mt-0.5 h-6 w-6 flex-shrink-0 text-emerald-600" />
              <div>
                <p className="font-bold text-gray-950">
                  {i + 1}. {s.title}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-gray-600">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>

        {masterClass && (
          <div className="mt-8 rounded-2xl border-2 border-emerald-200 bg-white p-5">
            <p className="font-bold text-gray-950">Your Live Workshop seat is included</p>
            <p className="mt-1 text-sm leading-relaxed text-gray-600">
              {masterClass.dateLabel}, {masterClass.timeLabel ?? "9:30 AM IST"}, live on Zoom with Sumit Sharma. The
              Zoom link comes in this WhatsApp group.
            </p>
            <a
              href={masterClass.whatsappGroupUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 py-3.5 text-base font-bold text-white hover:bg-emerald-700"
            >
              <MessageCircle className="h-5 w-5" /> Join the class group
            </a>
          </div>
        )}

        <div lang="hi" className="mt-8 rounded-2xl bg-white/70 p-5 text-left ring-1 ring-emerald-100">
          <p className="font-bold text-gray-950">पेमेंट मिल गया। आपका हफ़्ता बुक हो गया है!</p>
          <p className="mt-2 text-sm leading-relaxed text-gray-700">
            WhatsApp पर आपको एक लिंक मिलेगा। उसे खोलकर अपनी शुरुआत की तारीख और डाइटीशियन से पहली कॉल का समय चुनें।
            कॉल के बाद आपके लिए घर के खाने वाला 1 हफ़्ते का डाइट प्लान बनेगा।
          </p>
          {masterClass && (
            <p className="mt-2 text-sm leading-relaxed text-gray-700">
              सुमित शर्मा की Live Workshop की सीट भी इसमें शामिल है। Zoom लिंक पाने के लिए ऊपर दिए बटन से WhatsApp ग्रुप
              जॉइन करें।
            </p>
          )}
        </div>

        <p className="mt-8 text-sm text-gray-500">
          Paid at night? The link comes in the morning. No link after 30 minutes in the daytime?{" "}
          <a href={`https://wa.me/${SUPPORT_WHATSAPP}`} className="font-semibold text-emerald-700 underline">
            Message us on WhatsApp
          </a>{" "}
          (10 am – 7 pm).
        </p>
      </div>
    </div>
  );
};

export default StartWeekConfirmation;
