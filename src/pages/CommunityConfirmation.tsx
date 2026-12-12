import { useEffect } from "react";
import { CheckCircle2, Download, MessageCircle, PhoneCall } from "lucide-react";
import { useMeta } from "@/hooks/useMeta";
import { COMMUNITY_GROCERY_PDF } from "@/config/communityOffer";

/**
 * /community-confirm-3m (months 3) and /6-month-confirm (months 6) — Razorpay redirects here after a
 * Sumit's Community payment from /join or /6-month-offer (pages with the plan_3m_community* /
 * plan_6m_community* field). The team calls the buyer to set the start date (tomorrow or any day) and
 * activates the plan in the Svastha app; 6-month buyers also get a 1-on-1 call with Sumit (Ops books it).
 * Every buyer gets the Grocery List for Weight Loss (public/grocery-list-for-weight-loss.pdf).
 * Sumit's Community has no dietitian (owner, 11 Dec 2026).
 */
const CommunityConfirmation = ({ months }: { months: 3 | 6 }) => {
  useEffect(() => {
    window.scrollTo(0, 0);
    // No Purchase here (Sumit, 26 Nov 2026): the Razorpay payment page already sends it to the
    // pixel with the real amount; sending it again counted every sale twice.
  }, []);

  useMeta({
    title: "Payment received — Sumit's Community | Svastha",
    description: "Your Sumit's Community plan is confirmed.",
  });

  const six = months === 6;

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-white px-5 py-12">
      <div className="mx-auto max-w-xl text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-600" strokeWidth={2} />
        <h1 className="mt-5 text-3xl font-extrabold leading-tight text-gray-950 md:text-4xl">
          Payment received. Welcome to Sumit&apos;s Community!
        </h1>
        <p className="mt-3 text-base leading-relaxed text-gray-600 md:text-lg">
          Your <strong>Sumit&apos;s Community — {months} months</strong> plan is confirmed.
        </p>

        <a
          href={COMMUNITY_GROCERY_PDF}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-8 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 py-4 text-base font-extrabold text-white shadow-lg transition-transform duration-200 hover:scale-[1.02] hover:bg-emerald-500 md:text-lg"
        >
          <Download className="h-5 w-5 flex-shrink-0" />
          Download your Grocery List for Weight Loss
        </a>

        <div className="mt-8 space-y-4 text-left">
          <div className="flex gap-4 rounded-2xl border-2 border-emerald-100 bg-white p-5">
            <MessageCircle className="mt-0.5 h-6 w-6 flex-shrink-0 text-emerald-600" />
            <div>
              <p className="font-bold text-gray-950">Our team will call you</p>
              <p className="mt-1 text-sm leading-relaxed text-gray-600">
                Within one working day (10 am – 7 pm) on the mobile number you paid with, to set
                your start date — start tomorrow or any day — and activate your plan in the
                Svastha app.
              </p>
            </div>
          </div>
          {six && (
            <div className="flex gap-4 rounded-2xl border-2 border-emerald-100 bg-white p-5">
              <PhoneCall className="mt-0.5 h-6 w-6 flex-shrink-0 text-emerald-600" />
              <div>
                <p className="font-bold text-gray-950">Your 1-on-1 call with Sumit</p>
                <p className="mt-1 text-sm leading-relaxed text-gray-600">
                  Our Ops team will call you to book your 1-on-1 call with Sumit.
                </p>
              </div>
            </div>
          )}
        </div>

        <div lang="hi" className="mt-8 rounded-2xl bg-white/70 p-5 text-left ring-1 ring-emerald-100">
          <p className="font-bold text-gray-950">भुगतान मिल गया। Sumit&apos;s Community में आपका स्वागत है!</p>
          <p className="mt-2 text-sm leading-relaxed text-gray-700">
            हमारी टीम आपको कॉल करेगी, ताकि आपकी शुरुआत की तारीख तय हो सके (आप कल से या किसी भी
            दिन शुरू कर सकते हैं) और Svastha ऐप में आपका प्लान चालू किया जा सके।
          </p>
          {six && (
            <p className="mt-2 text-sm leading-relaxed text-gray-700">
              हमारी Ops टीम आपको कॉल करके Sumit के साथ आपकी 1-on-1 कॉल बुक करेगी।
            </p>
          )}
          <p className="mt-2 text-sm leading-relaxed text-gray-700">
            ऊपर दिए गए बटन से अपनी Grocery List for Weight Loss डाउनलोड करें।
          </p>
        </div>

        <p className="mt-8 text-sm text-gray-500">
          Questions? WhatsApp us at{" "}
          <a href="https://wa.me/917208683034" className="font-semibold text-emerald-700 underline">
            +91 72086 83034
          </a>{" "}
          (10 am – 7 pm) or email support@svastha.fit
        </p>
      </div>
    </div>
  );
};

export default CommunityConfirmation;
