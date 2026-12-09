import { useRef, useState } from "react";
import { Play } from "lucide-react";

/**
 * A 16:9 tap-to-play video that is hard to miss (Sumit, 9 Dec 2026: "make all
 * 3 look stand out"): thick coloured ring with a soft glow, a red "Watch" tag
 * at the top, a big pulsing play button and a caption bar at the bottom.
 * Nothing loads or plays until the visitor taps — then it plays with sound.
 */

function trackCustom(event: string, data?: Record<string, unknown>) {
  try {
    const fbq = (window as unknown as { fbq?: (...a: unknown[]) => void }).fbq;
    if (typeof fbq === "function") fbq("trackCustom", event, data);
  } catch {
    /* tracking must never block the user */
  }
}

interface Props {
  src: string;
  poster: string;
  /** "contain" keeps a non-16:9 cover whole (black sides). */
  posterFit?: "cover" | "contain";
  /** Red tag at the top, e.g. "Watch · 1:17 🔊". */
  tag: string;
  /** Caption bar along the bottom before play. */
  caption: string;
  captionSub?: string;
  /** Accessible title for the player. */
  title: string;
  /** Tailwind ring + glow classes. */
  frameClass?: string;
  /** Pixel custom-event prefix, e.g. "KirtiVideo" → KirtiVideoPlay / Half / Complete. */
  trackPrefix: string;
  page: string;
}

export const StandoutVideo = ({
  src,
  poster,
  posterFit = "cover",
  tag,
  caption,
  captionSub,
  title,
  frameClass = "ring-amber-300 shadow-[0_0_40px_rgba(251,191,36,0.55)]",
  trackPrefix,
  page,
}: Props) => {
  const [playing, setPlaying] = useState(false);
  const halfSent = useRef(false);

  const start = () => {
    setPlaying(true);
    trackCustom(`${trackPrefix}Play`, { page });
  };

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl bg-black ring-[6px] ${frameClass}`}
      style={{ paddingBottom: "56.25%" }}
    >
      {playing ? (
        <video
          className="absolute inset-0 h-full w-full bg-black object-contain"
          src={src}
          poster={poster}
          title={title}
          controls
          autoPlay
          playsInline
          preload="auto"
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (!halfSent.current && v.duration && v.currentTime / v.duration > 0.5) {
              halfSent.current = true;
              trackCustom(`${trackPrefix}Half`, { page });
            }
          }}
          onEnded={() => trackCustom(`${trackPrefix}Complete`, { page })}
        />
      ) : (
        <button
          type="button"
          onClick={start}
          aria-label={`Play: ${title}`}
          className="no-heartbeat group absolute inset-0 block h-full w-full cursor-pointer"
        >
          <img
            src={poster}
            alt=""
            className={`absolute inset-0 h-full w-full ${posterFit === "contain" ? "object-contain" : "object-cover"}`}
            loading="lazy"
          />

          {/* Tag */}
          <span className="absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-white shadow-lg md:text-sm">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
            </span>
            {tag}
          </span>

          {/* Play button */}
          <span className="absolute left-1/2 top-[45%] flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-red-600 shadow-2xl ring-8 ring-white/50 transition-transform group-hover:scale-110 sm:h-20 sm:w-20 md:h-24 md:w-24">
            <span className="absolute inset-0 animate-ping rounded-full bg-red-600/40" />
            <Play className="relative ml-1 h-8 w-8 fill-white text-white sm:h-9 sm:w-9 md:h-11 md:w-11" />
          </span>

          {/* Caption */}
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/60 to-transparent px-4 pb-3 pt-8 text-left">
            <span className="block text-base font-extrabold leading-tight text-white md:text-xl">{caption}</span>
            {captionSub && <span className="mt-0.5 block text-xs font-medium text-white/85 md:text-sm">{captionSub}</span>}
          </span>
        </button>
      )}
    </div>
  );
};
