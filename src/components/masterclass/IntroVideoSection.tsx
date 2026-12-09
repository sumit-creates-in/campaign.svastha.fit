import { motion } from "framer-motion";
import { SectionTitle } from "@/components/challenge/SectionTitle";
import { StandoutVideo } from "./StandoutVideo";

/**
 * Sumit's Master Class intro (re-edited 8 Dec 2026, no 21-day mentions).
 * 9 Dec 2026 (Sumit): moved out of the hero, which now leads with Kirti's
 * review; this sits between Kirti and Sushil.
 */
const INTRO_VIDEO = "/videos/mc-intro-no21day-web.mp4";
const INTRO_POSTER = "/videos/mc-intro-no21day-poster.jpg";

interface Props {
  ctaText: string;
  onCta: () => void;
}

export const IntroVideoSection = ({ ctaText, onCta }: Props) => (
  <section className="bg-gradient-to-br from-sky-50 via-indigo-50 to-violet-50 px-4 py-16 md:py-20">
    <div className="container mx-auto max-w-4xl">
      <SectionTitle
        eyebrow="From Sumit Sharma"
        title="What you'll learn in the Master Class"
        sub="A short message from Sumit Sharma, Yoga & Nutrition Coach and Founder of SVASTHA."
        className="mb-6 md:mb-8"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="mx-auto max-w-3xl"
      >
        <StandoutVideo
          src={INTRO_VIDEO}
          poster={INTRO_POSTER}
          tag="Watch · 2:19 🔊"
          caption="Live with Sumit Sharma"
          captionSub="Yoga & Nutrition Coach"
          title="Master Class intro with Sumit Sharma"
          frameClass="ring-indigo-300 shadow-[0_0_40px_rgba(129,140,248,0.55)]"
          trackPrefix="IntroVideo"
          page="masterclass"
        />
      </motion.div>
      <div className="mt-8 text-center">
        <button
          type="button"
          onClick={onCta}
          className="no-heartbeat rounded-full bg-gradient-to-r from-green-600 to-lime-500 px-8 py-4 text-lg font-bold text-white shadow-xl hover:from-green-700 hover:to-lime-600 md:px-10"
        >
          {ctaText}
        </button>
      </div>
    </div>
  </section>
);
