import { useEffect, useRef, useState } from "react";
import { testNote } from "@/lib/miniWeekTest";
import { useMeta } from "@/hooks/useMeta";
import { useBackSteps } from "@/hooks/useBackSteps";

import { MasterClassHero } from "@/components/masterclass/MasterClassHero";
import { AgendaSection } from "@/components/masterclass/AgendaSection";
import { DailyYogaSection } from "@/components/masterclass/DailyYogaSection";
import { ValueStackSection } from "@/components/masterclass/ValueStackSection";
import { MasterClassFAQ } from "@/components/masterclass/MasterClassFAQ";
import { MasterClassStickyBar } from "@/components/masterclass/MasterClassStickyBar";
import { MasterClassRegistrationModal } from "@/components/masterclass/MasterClassRegistrationModal";
import { ChatButton } from "@/components/masterclass/ChatButton";
import {
  PersonalizedOfferPopup,
  PersonalizedStartNowSection,
} from "@/components/masterclass/PersonalizedStartNow";
import {
  PersonalizedLeadModal,
  type PersonalizedOffer,
} from "@/components/masterclass/PersonalizedLeadModal";
import { StartChoiceModal } from "@/components/masterclass/StartChoiceModal";
import { StartChoiceTapModal } from "@/components/masterclass/StartChoiceTapModal";
import { StartWeekModal } from "@/components/masterclass/StartWeekModal";
import { CoachChoiceModal } from "@/components/masterclass/CoachChoiceModal";
import { AiWeekModal } from "@/components/masterclass/AiWeekModal";
import { MiniTestBar } from "@/components/masterclass/MiniTestBar";
import { FreeConsultationModal } from "@/components/masterclass/FreeConsultationModal";
import { SushilStorySection } from "@/components/challenge/SushilStorySection";
import { IntroVideoSection } from "@/components/masterclass/IntroVideoSection";

import {
  JyotiTestimonialSection,
  MeetYourMentorSection,
  WhoIsThisForSection,
} from "@/components/challenge";

import {
  FREE_CONSULTATION,
  MASTERCLASS,
  MINI_TEST,
  PERSONALIZED_START_NOW,
  PRICING,
  SHOW_COACH_CHOICE,
  SHOW_START_CHOICE,
} from "@/config/masterclass";

const OFFER_SEEN_KEY = "svastha_pers_popup_seen";
/**
 * The 21-day Personalized "start now" section and its ₹500-off popup.
 * Off from the 13 Dec 2026 Master Class: Sumit sells only the 12-week plans (8 Dec).
 */
const SHOW_START_NOW_21DAY = false;
const CONSULT_SEEN_KEY = "svastha_consult_popup_seen";

function seen(key: string) {
  try {
    return !!localStorage.getItem(key);
  } catch {
    return false;
  }
}
function markSeen(key: string) {
  try {
    localStorage.setItem(key, String(Date.now()));
  } catch {
    /* ignore */
  }
}

/** Which popup is on screen. Only one at a time. */
type Overlay =
  | null
  | "choose"
  | "coach"
  | "ai-week"
  | "week"
  | "masterclass"
  | "masterclass-direct"
  | "personalized"
  | "personalized-direct"
  | "offer"
  | "consult";

/** The step before each popup step, for the phone's Back button (same as the Back links inside the popups). */
const STEP_BEFORE: Partial<Record<NonNullable<Overlay>, NonNullable<Overlay>>> = {
  coach: "choose",
  "ai-week": "coach",
  week: SHOW_COACH_CHOICE ? "coach" : "choose",
  masterclass: "choose",
  personalized: "choose",
};

/**
 * Breathing room between sections. Sumit's note was that the page felt
 * clustered, especially on mobile, so every section gets clear air around it.
 */
const Gap = () => <div className="h-10 bg-white md:h-16" aria-hidden="true" />;

const MasterClass = () => {
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [offer, setOffer] = useState<PersonalizedOffer>("regular");
  const overlayRef = useRef<Overlay>(null);
  overlayRef.current = overlay;
  const close = () => setOverlay(null);
  useBackSteps(overlay, setOverlay, STEP_BEFORE, SHOW_COACH_CHOICE);
  const Choice = SHOW_COACH_CHOICE ? StartChoiceTapModal : StartChoiceModal;
  /** The hidden test page is for Mini only: the other two choices lead to real payment pages. */
  const onlyMini = (go: () => void) => () => (MINI_TEST ? testNote("This test is for Mini only. Please choose Start now, then Mini.") : go());

  /**
   * Every "Reserve seat" button opens the two-choice screen (Sumit, 22 Dec 2026):
   * ₹49 seat or ₹399 week with a dietitian. SHOW_START_CHOICE off = the ₹49 form
   * directly. (A 15 Nov choice screen with ₹2,490 was removed: nobody picked it.)
   * The start-now section, the ₹500-off popup and the free-call popup stay.
   */
  const openModal = () => setOverlay(SHOW_START_CHOICE ? "choose" : "masterclass-direct");
  const startPersonalized = (o: PersonalizedOffer, fromChoice: boolean) => {
    setOffer(o);
    setOverlay(fromChoice ? "personalized" : "personalized-direct");
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  /*
   * Two one-time popups, driven by scrolling:
   *  - the ₹500-off offer after 60% of the page;
   *  - "Book a free consultation call" when someone has reached the bottom and
   *    then scrolls back up (they read everything and are still unsure).
   * Neither interrupts another popup or the registration form.
   */
  useEffect(() => {
    let reachedBottomAt: number | null = null;
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max <= 0) return;
      const y = window.scrollY;
      const ratio = y / max;
      const busy = overlayRef.current !== null;

      if (ratio >= FREE_CONSULTATION.bottomAt) {
        reachedBottomAt = Math.max(reachedBottomAt ?? 0, y);
      }

      if (busy) return;

      if (SHOW_START_NOW_21DAY && ratio >= PERSONALIZED_START_NOW.popupAtScroll && !seen(OFFER_SEEN_KEY)) {
        markSeen(OFFER_SEEN_KEY);
        setOverlay("offer");
        return;
      }

      if (
        reachedBottomAt !== null &&
        y < reachedBottomAt - FREE_CONSULTATION.scrollUpPx &&
        !seen(CONSULT_SEEN_KEY)
      ) {
        markSeen(CONSULT_SEEN_KEY);
        setOverlay("consult");
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isModalOpen = overlay !== null;

  useMeta({
    title: MASTERCLASS.fullName,
    description: `Live 90-minute workshop with Sumit Sharma on Zoom — pick the date that suits you. The 5 Golden Rules, the right way to fast, and the Indian diet & fasting plan. ${PRICING.price} only.`,
    ogTitle: MASTERCLASS.fullName,
    ogDescription: `Live on Zoom with Sumit Sharma — pick your date. Learn the 5 Golden Rules and the Indian diet & fasting plan. ${PRICING.price} only.`,
    // Absolute URL from /public so WhatsApp and Facebook can actually resolve
    // it — the challenge page points at a /src/assets/ path that 404s once built.
    ogImage: "https://campaign.svastha.fit/masterclass-og.jpg",
    twitterImage: "https://campaign.svastha.fit/masterclass-og.jpg",
  });

  return (
    <div className="min-h-screen overflow-x-hidden bg-white pb-24 md:pb-20">
      <MiniTestBar />
      <MasterClassHero onRegister={openModal} />

      {/* 9 Dec 2026 (Sumit): Kirti's review now leads in the hero; then the
          intro, then Sushil's 40 kg story (approved 28 Nov 2026). */}
      <IntroVideoSection ctaText={`Reserve My Seat — ${PRICING.price}`} onCta={openModal} />
      <Gap />

      <SushilStorySection page="masterclass" noBeforeAfter standout ctaText={`Reserve My Seat — ${PRICING.price}`} onCta={openModal} />
      <Gap />

      <AgendaSection onRegister={openModal} />
      <Gap />


      {/*
        Meta reviews the page an ad opens (8 Dec 2026): no kg with a time frame,
        no list of health conditions, no before/after photo cards on this page.
        `clean` drops "in just 6 days" from the video titles.
      */}
      <JyotiTestimonialSection clean />
      <div className="h-16 bg-white md:h-24" aria-hidden="true" />

      <WhoIsThisForSection noHealth />
      <Gap />

      {/* Second path (Sumit, 15 Nov): start the Personalized plan without the class */}
      {SHOW_START_NOW_21DAY && (
        <>
          <PersonalizedStartNowSection onStart={() => startPersonalized("regular", false)} />
          <Gap />
        </>
      )}

      {/* What you actually do every day, and who you'll do it with */}
      <DailyYogaSection />
      <Gap />

      <MeetYourMentorSection
        scrollToRegistration={openModal}
        registerButtonText={`Reserve My Seat — ${PRICING.price}`}
      />
      <Gap />


      <ValueStackSection onRegister={openModal} />
      <Gap />

      <MasterClassFAQ />

      <MasterClassStickyBar onRegister={openModal} hidden={isModalOpen} />
      <ChatButton hidden={isModalOpen} />

      <MasterClassRegistrationModal
        isOpen={overlay === "masterclass" || overlay === "masterclass-direct"}
        onClose={close}
        onBack={overlay === "masterclass" ? () => setOverlay("choose") : undefined}
      />

      {overlay === "choose" && (
        <Choice
          onClose={close}
          onMasterClass={onlyMini(() => setOverlay("masterclass"))}
          onStartWeek={() => setOverlay(SHOW_COACH_CHOICE ? "coach" : "week")}
        />
      )}

      {overlay === "coach" && (
        <CoachChoiceModal
          onClose={close}
          onBack={() => setOverlay("choose")}
          onAi={() => setOverlay("ai-week")}
          onDietitian={onlyMini(() => setOverlay("week"))}
        />
      )}

      {overlay === "ai-week" && <AiWeekModal onClose={close} onBack={() => setOverlay("coach")} />}

      {overlay === "week" && (
        <StartWeekModal onClose={close} onBack={() => setOverlay(SHOW_COACH_CHOICE ? "coach" : "choose")} />
      )}

      {(overlay === "personalized" || overlay === "personalized-direct") && (
        <PersonalizedLeadModal
          offer={offer}
          onClose={close}
          onBack={overlay === "personalized" ? () => setOverlay("choose") : undefined}
        />
      )}

      {overlay === "offer" && (
        <PersonalizedOfferPopup
          onClose={close}
          onAccept={() => startPersonalized("popup", false)}
          onMasterClass={() => setOverlay("masterclass-direct")}
        />
      )}

      {overlay === "consult" && <FreeConsultationModal onClose={close} />}
    </div>
  );
};

export default MasterClass;
