import { Check, Mic, Salad, Video, type LucideIcon } from "lucide-react";
import { AI_WEEK } from "@/config/masterclass";

/**
 * What 1 week of Sumit's Community (₹199) gives (Sumit, 29 Dec 2026): Mini first, with her picture, then three main things, then the
 * small ones. Every line is true in the app: Mini sends the group's link, the group gets his voice notes morning and evening and the
 * Sunday reminders (BotPlus), and ₹199 comes off on Mini's own link (svastha-app supabase/mini-week, mw2).
 */
const MAIN: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Salad, title: "1-week personalised diet plan", text: "Made by Mini, with your home food" },
  { icon: Mic, title: "Sumit's guidance", text: "Daily voice notes in the SVASTHA Community WhatsApp group" },
  { icon: Video, title: "Live session with Sumit Sharma", text: "Every Sunday at 12 PM" },
];

const SMALL = ["Live group yoga", "Class recordings", "Fasting tracker", "Weight tracker", "The SVASTHA app", "7 full days"];

export const CommunityWeekFeatures = () => (
  <div className="pb-4">
    <div className="flex items-center gap-3.5 rounded-2xl bg-emerald-700 p-3.5 text-white">
      <img src="/start-now/mini-512.webp" alt="Mini" width={80} height={80} className="h-20 w-20 flex-shrink-0 rounded-full border-2 border-white object-cover" />
      <div className="min-w-0">
        <p className="text-[17px] font-bold leading-snug">Mini, your personal weight loss AI coach</p>
        <p className="mt-1 text-sm leading-snug text-emerald-50">Call or message her any time, day or night</p>
      </div>
    </div>
    <ul className="mt-3.5 space-y-3">
      {MAIN.map((f) => (
        <li key={f.title} className="flex gap-3">
          <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
            <f.icon className="h-5 w-5" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block text-[15px] font-bold leading-snug text-gray-900">{f.title}</span>
            <span className="mt-0.5 block text-sm leading-snug text-gray-700">{f.text}</span>
          </span>
        </li>
      ))}
    </ul>
    <ul className="mt-3.5 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-emerald-200 pt-3">
      {SMALL.map((s) => (
        <li key={s} className="flex gap-1.5 text-[13px] leading-snug text-gray-700">
          <Check className="mt-px h-4 w-4 flex-shrink-0 text-emerald-600" strokeWidth={3} aria-hidden />
          <span>{s}</span>
        </li>
      ))}
    </ul>
    <p className="mt-3 text-sm font-semibold leading-snug text-emerald-900">
      Go on with a longer plan before your week ends, and Mini sends you a link with {AI_WEEK.price} taken off.
    </p>
  </div>
);
