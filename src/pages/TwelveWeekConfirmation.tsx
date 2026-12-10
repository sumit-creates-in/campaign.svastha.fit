import { useEffect } from "react";
import { CheckCircle2, MessageCircle, Smartphone, Users } from "lucide-react";
import { useMeta } from "@/hooks/useMeta";
import {
  TWELVE_WEEK_FLASH_BONUS_LABEL,
  TWELVE_WEEK_GROUP_START,
  TWELVE_WEEK_GROUP_WHATSAPP,
  TWELVE_WEEK_GROUP_WHATSAPP_READY,
} from "@/config/twelveWeekOffer";

/**
 * /12-week-confirm-group and /12-week-confirm-personalized — Razorpay redirects
 * here after a successful 12-week payment from /join (pages with the
 * plan_12w_group / plan_12w_personalized field). The flash pages redirect to
 * /12-week-confirm-group-flash and /12-week-confirm-personalized-flash (bonus = true):
 * same page plus the 2 bonus weeks.
 * No Purchase here: the Razorpay payment pages send it to the pixel with the
 * real amount (same rule as /6-month-confirm, Sumit 26 Nov 2026).
 */
const TwelveWeekConfirmation = ({
  plan,
  bonus = false,
}: {
  plan: "group" | "personalized";
  bonus?: boolean;
}) => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useMeta({
    title: "Payment received — 12-Week Plan | Svastha",
    description: "Your 12-week Svastha plan is confirmed.",
  });

  const group = plan === "group";

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-white px-5 py-12">
      <div className="mx-auto max-w-xl text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-600" strokeWidth={2} />
        <h1 className="mt-5 text-3xl font-extrabold leading-tight text-gray-950 md:text-4xl">
          Payment received. Welcome!
        </h1>
        <p className="mt-3 text-base leading-relaxed text-gray-600 md:text-lg">
          Your <strong>{group ? "12-Week Group" : "12-Week Personalized"}</strong> plan is confirmed.
          {group ? ` Your batch starts on ${TWELVE_WEEK_GROUP_START}.` : " Your dietitian will be with you within 48 hours."}
        </p>
        {bonus && (
          <p className="mx-auto mt-4 max-w-md rounded-2xl bg-amber-100 px-4 py-3 text-base font-bold text-amber-950">
            🎁 Flash bonus included: you get {TWELVE_WEEK_FLASH_BONUS_LABEL}.
          </p>
        )}

        {group && TWELVE_WEEK_GROUP_WHATSAPP_READY && (
          <a
            href={TWELVE_WEEK_GROUP_WHATSAPP}
            className="mt-8 flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-4 text-base font-extrabold text-white shadow-lg transition-transform duration-200 hover:scale-[1.02] md:text-lg"
          >
            <Users className="h-5 w-5" />
            Join the batch WhatsApp group
          </a>
        )}

        <div className="mt-8 space-y-4 text-left">
          {group ? (
            <div className="flex gap-4 rounded-2xl border-2 border-emerald-100 bg-white p-5">
              <MessageCircle className="mt-0.5 h-6 w-6 flex-shrink-0 text-emerald-600" />
              <div>
                <p className="font-bold text-gray-950">Everything comes in the group</p>
                <p className="mt-1 text-sm leading-relaxed text-gray-600">
                  {TWELVE_WEEK_GROUP_WHATSAPP_READY
                    ? "The first-day session time, the Zoom link, your diet plan and the class timetable are shared in the batch WhatsApp group. Please join it now."
                    : "Our team will send you the batch WhatsApp group link on WhatsApp. The first-day session time, the Zoom link, your diet plan and the class timetable are shared in that group."}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex gap-4 rounded-2xl border-2 border-emerald-100 bg-white p-5">
              <MessageCircle className="mt-0.5 h-6 w-6 flex-shrink-0 text-emerald-600" />
              <div>
                <p className="font-bold text-gray-950">Our team will call you</p>
                <p className="mt-1 text-sm leading-relaxed text-gray-600">
                  Within one working day (10 am – 7 pm) on the mobile number you paid
                  with, to set your start date and introduce your dietitian.
                </p>
              </div>
            </div>
          )}
          <div className="flex gap-4 rounded-2xl border-2 border-emerald-100 bg-white p-5">
            <Smartphone className="mt-0.5 h-6 w-6 flex-shrink-0 text-emerald-600" />
            <div>
              <p className="font-bold text-gray-950">Keep your details ready</p>
              <p className="mt-1 text-sm leading-relaxed text-gray-600">
                Your current weight, any health condition (thyroid, PCOS, sugar, BP)
                and your goal — it helps us set up your 12 weeks.
              </p>
            </div>
          </div>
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

export default TwelveWeekConfirmation;
