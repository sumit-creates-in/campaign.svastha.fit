import type { ReactNode } from "react";
import { ArrowLeft, X } from "lucide-react";

/** The Register frame: Back, Close and "Step x of y" on top, scrolling middle, one button at the bottom. */
interface Props {
  step: number;
  total: number;
  title: string;
  onClose: () => void;
  onBack?: () => void;
  footer?: ReactNode;
  children: ReactNode;
}

export const StepSheet = ({ step, total, title, onClose, onBack, footer, children }: Props) => (
  <div
    className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
    role="dialog"
    aria-modal="true"
    aria-labelledby="step-sheet-title"
  >
    <div className="relative flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
      <div className="border-b border-gray-100 px-5 pb-3 pt-4">
        <div className="flex min-h-5 items-center justify-between gap-3">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="no-heartbeat inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-gray-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="no-heartbeat text-gray-400 transition-colors hover:text-gray-900"
            aria-label="Close"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>
        <div className="mt-2.5 flex items-center gap-2">
          <div className="flex flex-1 gap-1.5">
            {Array.from({ length: total }, (_, i) => (
              <span
                key={i}
                className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${i < step ? "bg-emerald-500" : "bg-gray-200"}`}
              />
            ))}
          </div>
          <span className="text-[11px] font-semibold text-gray-500">
            Step {step} of {total}
          </span>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-5 pb-5 pt-4">
        <h2 id="step-sheet-title" className="mb-4 text-xl font-bold leading-snug text-gray-900">
          {title}
        </h2>
        {children}
      </div>
      {footer && <div className="border-t border-gray-100 px-5 pb-5 pt-3">{footer}</div>}
    </div>
  </div>
);

export const primaryButtonClass =
  "no-heartbeat inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-green-600 to-lime-500 px-5 py-4 text-base font-bold text-white shadow-lg transition-all hover:from-green-700 hover:to-lime-600 disabled:opacity-70";
