import { ArrowRight, Check, Zap } from "lucide-react";
import { MASTERCLASS, PRICING, START_WEEK } from "@/config/masterclass";
import { Overlay } from "./leadFormBits";

/**
 * Register's first screen (Sumit, 22 Dec 2026): ₹49 Master Class seat, or start right away
 * with a dietitian for a week at ₹399. A 15 Nov version (dietitian at ₹2,490) was removed
 * because nobody picked it and it added a step, so compare ₹49 seats before and after.
 * Off switch: SHOW_START_CHOICE in config/masterclass.ts.
 */
interface Props {
  onClose: () => void;
  onStartWeek: () => void;
  onMasterClass: () => void;
}

const Point = ({ children }: { children: React.ReactNode }) => (
  <li className="flex gap-2 text-[13px] leading-snug text-gray-700">
    <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" strokeWidth={3} />
    <span>{children}</span>
  </li>
);

export const StartChoiceModal = ({ onClose, onStartWeek, onMasterClass }: Props) => (
  <Overlay onClose={onClose} labelledBy="start-choice-title" maxWidth="max-w-2xl" z="z-50">
    <div className="px-4 pb-5 pt-7 md:px-7 md:pb-7">
      <h2 id="start-choice-title" className="mb-5 px-7 text-center text-lg font-extrabold text-gray-900 md:text-2xl">
        How would you like to start?
      </h2>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col rounded-2xl border-2 border-gray-200 bg-white p-4">
          <h3 className="text-base font-extrabold text-gray-900 md:text-lg">Learn first at the live Master Class</h3>
          <ul className="mt-3 space-y-2">
            <Point>Live on Zoom with Sumit Sharma, {MASTERCLASS.durationLabel}</Point>
            <Point>The 5 Golden Rules, with home-cooked Indian food</Point>
            <Point>The right way to fast</Point>
          </ul>
          <div className="mt-auto pt-4">
            <button
              type="button"
              onClick={onMasterClass}
              className="w-full rounded-full bg-gradient-to-r from-green-600 to-lime-500 px-5 py-3.5 text-base font-bold text-white shadow-lg transition-all hover:from-green-700 hover:to-lime-600"
            >
              Reserve my seat — {PRICING.price}
            </button>
          </div>
        </div>

        <div className="relative flex flex-col rounded-2xl border-2 border-emerald-500 bg-emerald-50/50 p-4">
          <span className="absolute -top-3 left-4 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white">
            <Zap className="h-3.5 w-3.5" /> Start right away
          </span>
          <h3 className="mt-1 text-base font-extrabold text-gray-900 md:text-lg">1 week with your own dietitian</h3>
          <ul className="mt-3 space-y-2">
            <Point>A call with your dietitian, at a time you pick</Point>
            <Point>A 1-week diet plan made for you, with home food</Point>
            <Point>Your dietitian guides you through the week</Point>
            <Point>Live group yoga classes</Point>
            <Point>Fasting and weight tracker in the SVASTHA app</Point>
            <Point>Sunday Community Meet with Sumit Sharma</Point>
          </ul>
          <div className="mt-auto pt-4">
            <button
              type="button"
              onClick={onStartWeek}
              className="no-heartbeat inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-emerald-600 bg-white px-5 py-3 text-base font-bold text-emerald-700 transition-colors hover:bg-emerald-50"
            >
              Start my week — {START_WEEK.price} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </Overlay>
);
