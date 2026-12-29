import { ArrowRight, Check, UserRound, Video, type LucideIcon } from "lucide-react";
import { AI_WEEK, MASTERCLASS, PRICING, SHOW_COACH_CHOICE, START_WEEK, openSessions } from "@/config/masterclass";
import { trackCustom } from "@/lib/crmLead";
import { StepSheet } from "./StepSheet";

/**
 * Step 1 of Register: the ₹49 Live Workshop, or start now with a coach. No button at the bottom (Sumit, 29 Dec 2026):
 * a tap on the option itself goes to the next step, and Back comes here again.
 * Shown when SHOW_COACH_CHOICE is on; until then the public page keeps StartChoiceModal. When Mini goes public, delete that one.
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
    points: [`Live on Zoom, ${MASTERCLASS.durationLabel}`, "The 5 Golden Rules and the right way to fast"],
  },
  {
    id: "week",
    icon: UserRound,
    title: "Start now",
    line: SHOW_COACH_CHOICE ? "1 week with your own coach and diet plan" : "1 week with your own dietitian",
    price: SHOW_COACH_CHOICE ? `from ${AI_WEEK.price}` : START_WEEK.price,
    points: SHOW_COACH_CHOICE
      ? ["In Sumit's Community, or with a dietitian", "Home-cooked food, live yoga and the SVASTHA app"]
      : ["A 1-week diet plan made for you, with home food", "First call at a time you pick"],
  },
];

export const StartChoiceTapModal = ({ onClose, onStartWeek, onMasterClass }: Props) => {
  const pick = (choice: Choice) => {
    trackCustom("MCStartChoice", { page: "masterclass", choice });
    if (choice === "week") onStartWeek();
    else onMasterClass();
  };

  return (
    <StepSheet step={1} total={3} title="How would you like to start?" onClose={onClose}>
      <div className="space-y-3">
        {OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => pick(o.id)}
            className="no-heartbeat block w-full rounded-2xl border-2 border-emerald-500 bg-emerald-50/60 p-4 text-left transition-transform duration-150 hover:bg-emerald-50 active:scale-[0.98] motion-reduce:transition-none"
          >
            <span className="flex items-center gap-3">
              <o.icon className="h-6 w-6 flex-shrink-0 text-emerald-600" />
              <span className="min-w-0 flex-1 text-lg font-bold leading-snug text-gray-900">{o.title}</span>
              <span className="text-lg font-extrabold text-gray-900">{o.price}</span>
            </span>
            <span className="mt-1 block text-[15px] font-medium leading-snug text-gray-800">{o.line}</span>
            <span className="mt-3 flex items-end gap-3">
              <span className="min-w-0 flex-1 space-y-1.5">
                {o.points.map((p) => (
                  <span key={p} className="flex gap-2 text-sm leading-snug text-gray-700">
                    <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" strokeWidth={3} />
                    <span>{p}</span>
                  </span>
                ))}
              </span>
              <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white">
                <ArrowRight className="h-5 w-5" />
              </span>
            </span>
          </button>
        ))}
      </div>
    </StepSheet>
  );
};
