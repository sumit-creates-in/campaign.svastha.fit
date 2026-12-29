import { useState } from "react";
import { ArrowRight, Check, ChevronDown, Moon, CalendarClock, type LucideIcon } from "lucide-react";
import { AI_WEEK, PRICING, START_WEEK, openSessions } from "@/config/masterclass";
import { trackCustom } from "@/lib/crmLead";
import { StepSheet, primaryButtonClass } from "./StepSheet";

/**
 * Step 2 of "Start now" (Sumit, 29 Dec 2026): Mini, Weight Loss AI Coach (₹199) or a dietitian (₹399), both 1 week.
 * The picked card opens, one button at the bottom follows it.
 */
interface Props {
  onClose: () => void;
  onBack: () => void;
  onAi: () => void;
  onDietitian: () => void;
}

type Coach = "ai" | "dietitian";

const Faces = ({ srcs }: { srcs: string[] }) => (
  <span className="flex w-14 flex-shrink-0 justify-center">
    {srcs.map((s, i) => (
      <img
        key={s}
        src={s}
        alt=""
        width={56}
        height={56}
        className={`rounded-full border-2 border-white object-cover ${srcs.length > 1 ? "h-10 w-10" : "h-14 w-14"} ${i ? "-ml-4" : ""}`}
      />
    ))}
  </span>
);

const COACHES: { id: Coach; faces: string[]; title: string; when: string; whenIcon: LucideIcon; price: string; button: string; points: string[] }[] = [
  {
    id: "ai",
    faces: ["/start-now/mini-512.webp"],
    title: "Mini, Weight Loss AI Coach",
    when: "Start in minutes, day or night",
    whenIcon: Moon,
    price: AI_WEEK.price,
    button: "Start with Mini",
    points: [
      // = Sumit's Community for one week (svastha-app supabase/mini-week). The 3 extra days are not promised here: Mini tells them.
      "Call Mini right after you pay, for about 10 minutes",
      "Your home-food diet plan on WhatsApp, and a second call to go through it",
      "Onboarding day first, then 7 full days on your plan",
      "Live group yoga classes and recordings",
      "Fasting and weight tracker in the SVASTHA app",
      "Sunday meet with Sumit, and his community group",
      "Message Mini any time, day or night",
    ],
  },
  {
    id: "dietitian",
    faces: ["/start-now/muskan.webp", "/start-now/vishakha.webp"],
    title: "Dietitian, Human Coach",
    when: "First call within 24 hours",
    whenIcon: CalendarClock,
    price: START_WEEK.price,
    button: "Start with a dietitian",
    points: [
      "First call at a time you pick",
      "A 1-week diet plan made for you, with home food",
      "Your dietitian guides you through the week",
      "Live group yoga, fasting and weight tracker, and the Sunday meet with Sumit",
      ...(openSessions().length ? [`Your Live Workshop seat (${PRICING.price}) is included`] : []),
      `Move to a longer plan within the week and ${START_WEEK.price} comes off its price`,
    ],
  },
];

export const CoachChoiceModal = ({ onClose, onBack, onAi, onDietitian }: Props) => {
  const [coach, setCoach] = useState<Coach>("ai");
  const picked = COACHES.find((c) => c.id === coach)!;

  const go = () => {
    trackCustom("MCCoachChoice", { page: "masterclass", choice: coach });
    if (coach === "ai") onAi();
    else onDietitian();
  };

  return (
    <StepSheet
      step={2}
      total={coach === "ai" ? 3 : 4}
      title="Who should guide you?"
      onClose={onClose}
      onBack={onBack}
      footer={
        <button type="button" onClick={go} className={primaryButtonClass}>
          {picked.button} — {picked.price} <ArrowRight className="h-4 w-4" />
        </button>
      }
    >
      <div className="space-y-3">
        {COACHES.map((c) => {
          const open = c.id === coach;
          return (
            <div
              key={c.id}
              className={`rounded-2xl border-2 transition-colors ${open ? "border-emerald-500 bg-emerald-50/60" : "border-gray-200 bg-white"}`}
            >
              <button
                type="button"
                aria-expanded={open}
                aria-controls={`coach-${c.id}`}
                onClick={() => setCoach(c.id)}
                className="no-heartbeat flex w-full items-center gap-3 px-3.5 py-3.5 text-left"
              >
                <Faces srcs={c.faces} />
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-bold leading-snug text-gray-900">{c.title}</span>
                  <span className="mt-0.5 flex items-start gap-1.5 text-sm font-medium leading-snug text-emerald-800">
                    <c.whenIcon className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
                    {c.when}
                  </span>
                </span>
                <span className="text-right">
                  <span className="block text-lg font-extrabold leading-tight text-gray-900">{c.price}</span>
                  <span className="block text-[13px] text-gray-600">1 week</span>
                </span>
                <ChevronDown
                  className={`h-5 w-5 flex-shrink-0 text-gray-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                />
              </button>
              <div
                id={`coach-${c.id}`}
                aria-hidden={!open}
                className={`grid transition-[grid-template-rows] duration-200 ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
              >
                <div className="overflow-hidden px-4">
                  <ul className="space-y-2 pb-4">
                    {c.points.map((p) => (
                      <li key={p} className="flex gap-2 text-sm leading-snug text-gray-700">
                        <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" strokeWidth={3} />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          );
        })}
        <p className="px-1 text-[13px] leading-snug text-gray-700">
          Pregnant, on insulin, or under treatment for a serious illness? Please choose the dietitian.
        </p>
      </div>
    </StepSheet>
  );
};
