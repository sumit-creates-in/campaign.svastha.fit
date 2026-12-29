import { useState } from "react";
import { ArrowRight, Check, ChevronDown, UserRound, Video, type LucideIcon } from "lucide-react";
import { AI_WEEK, MASTERCLASS, PRICING, SHOW_COACH_CHOICE, START_WEEK, openSessions } from "@/config/masterclass";
import { trackCustom } from "@/lib/crmLead";
import { StepSheet, primaryButtonClass } from "./StepSheet";

/**
 * Step 1 of Register (Sumit, 22 Dec 2026): pick the ₹49 Master Class or the ₹399 week with a
 * dietitian. Only the picked option shows its details; one button at the bottom follows it.
 * The ₹49 class is picked already, so it costs one tap. A 15 Nov choice screen (dietitian at
 * ₹2,490) was removed because nobody picked it: compare ₹49 seats before and after.
 * Off switch: SHOW_START_CHOICE in config/masterclass.ts.
 */
interface Props {
  onClose: () => void;
  onStartWeek: () => void;
  onMasterClass: () => void;
}

type Choice = "class" | "week";

/** "Start on 3rd Jan" (Sumit, 22 Dec 2026), from the next open class; no date open: no date in the heading. */
function classTitle(): string {
  const next = openSessions()[0];
  if (!next) return "Live Workshop";
  const part = (o: Intl.DateTimeFormatOptions) =>
    new Date(next.startsAt).toLocaleDateString("en-IN", { ...o, timeZone: "Asia/Kolkata" });
  const day = Number(part({ day: "numeric" }));
  const suffix = day > 10 && day < 14 ? "th" : (["th", "st", "nd", "rd"][day % 10] ?? "th");
  return `Start on ${day}${suffix} ${part({ month: "short" })}`;
}

const OPTIONS: { id: Choice; icon: LucideIcon; title: string; line: string; price: string; points: string[] }[] = [
  {
    id: "class",
    icon: Video,
    title: classTitle(),
    line: "Live Workshop with Sumit Sharma",
    price: PRICING.price,
    points: [
      `Live on Zoom, ${MASTERCLASS.durationLabel}`,
      "The 5 Golden Rules, with home-cooked Indian food",
      "The right way to fast",
    ],
  },
  {
    id: "week",
    icon: UserRound,
    title: "Start now",
    line: SHOW_COACH_CHOICE ? "1 week with your own coach" : "1 week with your own dietitian",
    price: SHOW_COACH_CHOICE ? `from ${AI_WEEK.price}` : START_WEEK.price,
    points: SHOW_COACH_CHOICE ? [
      "No waiting for the workshop day",
      "A 1-week diet plan with home food, set to suit you",
      "Next step: choose your coach, AI or dietitian",
    ] : [
      "First call at a time you pick",
      "A 1-week diet plan made for you, with home food",
      "Your dietitian guides you through the week",
      "Live group yoga, fasting and weight tracker, and the Sunday meet with Sumit",
      // Both decided by Sumit, 22 Dec 2026. The seat only while a class date is open.
      ...(openSessions().length ? [`Your Live Workshop seat (${PRICING.price}) is included`] : []),
      `Move to a longer plan within the week and ${START_WEEK.price} comes off its price`,
    ],
  },
];

export const StartChoiceModal = ({ onClose, onStartWeek, onMasterClass }: Props) => {
  const [choice, setChoice] = useState<Choice>("class");
  const picked = OPTIONS.find((o) => o.id === choice)!;

  const go = () => {
    trackCustom("MCStartChoice", { page: "masterclass", choice });
    if (choice === "week") onStartWeek();
    else onMasterClass();
  };

  return (
    <StepSheet
      step={1}
      total={3} // with Mini 3, with a dietitian 4 (the next step shows it)
      title="How would you like to start?"
      onClose={onClose}
      footer={
        <button type="button" onClick={go} className={primaryButtonClass}>
          {SHOW_COACH_CHOICE && choice === "week" ? "Choose your coach" : `Continue — ${picked.price}`} <ArrowRight className="h-4 w-4" />
        </button>
      }
    >
      <div className="space-y-3">
        {OPTIONS.map((o) => {
          const open = o.id === choice;
          return (
            <div
              key={o.id}
              className={`rounded-2xl border-2 transition-colors ${open ? "border-emerald-500 bg-emerald-50/60" : "border-gray-200 bg-white"}`}
            >
              <button
                type="button"
                aria-expanded={open}
                aria-controls={`start-${o.id}`}
                onClick={() => setChoice(o.id)}
                className="no-heartbeat flex w-full items-center gap-3 px-4 py-4 text-left"
              >
                <o.icon className="h-6 w-6 flex-shrink-0 text-emerald-600" />
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-bold text-gray-900">{o.title}</span>
                  <span className="block text-sm leading-snug text-gray-600">{o.line}</span>
                </span>
                <span className="text-lg font-extrabold text-gray-900">{o.price}</span>
                <ChevronDown
                  className={`h-5 w-5 flex-shrink-0 text-gray-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                />
              </button>
              <div
                id={`start-${o.id}`}
                aria-hidden={!open}
                className={`grid transition-[grid-template-rows] duration-200 ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
              >
                <ul className="space-y-2 overflow-hidden px-4">
                  {o.points.map((p, i) => (
                    <li key={p} className={`flex gap-2 text-sm leading-snug text-gray-700 ${i === o.points.length - 1 ? "pb-4" : ""}`}>
                      <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" strokeWidth={3} />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>
    </StepSheet>
  );
};
