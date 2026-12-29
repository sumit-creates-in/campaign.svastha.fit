import { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// Master Class page on/off (2 Dec 2026: off — no Master Class for B158;
// 8 Dec 2026 Sumit: back on for the Sun 13 Dec 11:00 AM Master Class).
const MASTERCLASS_ON = true;
// /join = the 12-week offer (Sumit, 8 Dec 2026: only 12-Week Group + 12-Week
// Personalized, no 21-day offer). false = the old 21-day /join (MasterClassOffer).
const JOIN_IS_12_WEEK = true;
// 12 Dec 2026 (owner): from Sun 13 Dec /join = Sumit's Community 3 / 6 months (CommunityOffer),
// replacing the 12-week offer. false = back to the 12-week /join (undo).
const JOIN_IS_COMMUNITY = true;

// Pages
import Index from "./pages/Index";
import FatLossCampaign from "./pages/FatLossCampaign";
import FatLossCampaignInt from "./pages/FatLossCampaignInt";
import FourteenDayCampaign from "./pages/FourteenDayCampaign";
import YogaWithSumit from "./pages/YogaWithSumit";
import TransformationProgram from "./pages/TransformationProgram";
import RegistrationConfirm14WLYC from "./pages/RegistrationConfirm14WLYC";
import RegistrationConfirm14WLYCInt from "./pages/RegistrationConfirm14WLYCInt";
import RegistrationConfirm21WLYC from "./pages/RegistrationConfirm21WLYC";
import Ultimate21DayChallenge from "./pages/Ultimate21DayChallenge";
import TwentyOneDayFreeConsultation from "./pages/TwentyOneDayFreeConsultation";
import ChallengeOffer from "./pages/ChallengeOffer";
import MasterClass from "./pages/MasterClass";
import MasterClassConfirmed from "./pages/MasterClassConfirmed";
import MasterClassOffer from "./pages/MasterClassOffer";
import PersonalizedOffer from "./pages/PersonalizedOffer";
import AiCoachPaymentConfirmation from "./pages/AiCoachPaymentConfirmation";
import SixMonthOffer from "./pages/SixMonthOffer";
import SixMonthConfirmation from "./pages/SixMonthConfirmation";
import TwelveWeekOffer from "./pages/TwelveWeekOffer";
import TwelveWeekConfirmation from "./pages/TwelveWeekConfirmation";
import CommunityOffer from "./pages/CommunityOffer";
import CommunityConfirmation from "./pages/CommunityConfirmation";
import StartWeekConfirmation from "./pages/StartWeekConfirmation";
import MiniWeekConfirmation from "./pages/MiniWeekConfirmation";
import UsMasterClass from "./pages/UsMasterClass";
import UsWomenMasterClass from "./pages/UsWomenMasterClass";
import UsLiveYoga from "./pages/UsLiveYoga";
import UsChallengeCall from "./pages/UsChallengeCall";
import UsMasterClassConfirmed from "./pages/UsMasterClassConfirmed";
import UsPersonalPlanConfirmed from "./pages/UsPersonalPlanConfirmed";
import NavFitChallenge from "./pages/NavFitChallenge";
import NavFitChallengeConfirmed from "./pages/NavFitChallengeConfirmed";
import Global21DayWeightLossChallenge from "./pages/Global21DayWeightLossChallenge";
import International21DayWeightLossChallenge from "./pages/International21DayWeightLossChallenge";
import TwentyOneDayTotalBodyTransformationProgram from "./pages/TwentyOneDayTotalBodyTransformationProgram";
import Loseweightwithvaishnavi from "./pages/Loseweightwithvaishnavi";
import ThankYouLoseWeightVaishnavi from "./pages/ThankYouLoseWeightVaishnavi";
import U21DWLCPaymentConfirmation from "./pages/U21DWLCPaymentConfirmation";
import JoinSvasthaCommunity from "./pages/JoinSvasthaCommunity";
import JoinSvasthaCommunityUSA from "./pages/JoinSvasthaCommunityUSA";
import JoinsSvasthaCommunity from "./pages/JoinsSvasthaCommunity";
import NotFound from "./pages/NotFound";

// Context and Guards

import { CountryProvider } from "./contexts/CountryContext";
import { InternationalRouteGuard } from "./components/campaign/Routeguards";
import UaeGroupPersonalized from "./pages/UaeGroupPersonalized";
import SevenDayDetoxChallenge from "./pages/SevenDayDetoxChallenge";

const queryClient = new QueryClient();

/** Sends the visitor to another site (keeps any ?utm=… query string). */
function ExternalRedirect({ to }: { to: string }) {
  useEffect(() => {
    window.location.replace(to + window.location.search);
  }, [to]);
  return null;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <CountryProvider>
          <BrowserRouter>
            <Routes>
              {/* Sumit, 25 Nov 2026: the bare domain goes to the main site. */}
              <Route path="/" element={<ExternalRedirect to="https://svastha.fit" />} />

              <Route path="/Ultimate-21-day-weight-loss-challenge" element={<Ultimate21DayChallenge />} />
              <Route path="/21-day-challenge" element={<ChallengeOffer />} />
              <Route path="/21-day-free-consultation" element={<TwentyOneDayFreeConsultation />} />
              {/* Same page without "free" in the address (27 Nov 2026); the old address keeps working. */}
              <Route path="/21-day-consultation" element={<TwentyOneDayFreeConsultation />} />

              {/* Master Class — ₹49 paid webinar funnel.
                  Deliberately NOT geo-redirected: 7:30 PM IST works across the
                  Gulf, and bouncing that traffic throws away paying registrants. */}
              {/* 2 Dec 2026 (Sumit): no Master Class for the B158 batch — sell the 21 Day Challenge directly.
                  To bring the Master Class back, set MASTERCLASS_ON to true. */}
              <Route path="/masterclass" element={MASTERCLASS_ON ? <MasterClass /> : <Navigate to="/Ultimate-21-day-weight-loss-challenge" replace />} />
              <Route path="/Masterclass" element={MASTERCLASS_ON ? <MasterClass /> : <Navigate to="/Ultimate-21-day-weight-loss-challenge" replace />} />
              <Route
                path="/Ultimate-21-Day-Weight-Loss-Challenge-Master-Class"
                element={MASTERCLASS_ON ? <MasterClass /> : <Navigate to="/Ultimate-21-day-weight-loss-challenge" replace />}
              />

              {/* Razorpay redirects here after a successful ₹49 payment.
                  Set this URL in the Payment Page's post-payment settings. */}
              <Route
                path="/masterclass-confirmed"
                element={<MasterClassConfirmed />}
              />

              {/* The offer page shared in the WhatsApp group after the class.
                  Master Class pricing switches itself off at the deadline in
                  src/config/masterclass.ts — no redeploy needed. */}
              {/* US Master Class — $19 seat via Stripe, for Indians in the USA.
                  Built from the International 21 Day Challenge page. Not
                  geo-guarded, so it can be previewed from India. */}
              {/* 20 Nov 2026: women-only US Master Class (India /masterclass design). The Sept page stays at /us-masterclass-2026-09. */}
              {/* 3 Dec 2026: US free 14-day live yoga trial for 40+ (Sumit). */}
              {/* 5 Dec 2026: US lead page — book a 15-min call about the Personalized 21-Day Plan (Sumit). */}
              <Route path="/us-21-day-call" element={<UsChallengeCall />} />
              <Route path="/us-21day" element={<UsChallengeCall />} />
              <Route path="/us-live-yoga" element={<UsLiveYoga />} />
              <Route path="/us-yoga" element={<UsLiveYoga />} />
              <Route path="/us-masterclass" element={<UsWomenMasterClass />} />
              <Route path="/masterclass-usa" element={<UsWomenMasterClass />} />
              <Route path="/us-masterclass-women" element={<UsWomenMasterClass />} />
              <Route path="/us-masterclass-2026-09" element={<UsMasterClass />} />
              {/* Stripe redirects here after payment (set on both payment links). */}
              <Route path="/us-masterclass-confirmed" element={<UsMasterClassConfirmed />} />
              <Route path="/us-personal-plan-confirmed" element={<UsPersonalPlanConfirmed />} />

              {/* Nav Fit Challenge — 9 day Navratri fasting program (Oct 2026) */}
              <Route path="/nav-fit-challenge" element={<NavFitChallenge />} />
              <Route path="/navfit" element={<NavFitChallenge />} />
              <Route path="/navratri" element={<NavFitChallenge />} />
              <Route path="/nav-fit-challenge-confirmed" element={<NavFitChallengeConfirmed />} />
              <Route path="/join" element={JOIN_IS_COMMUNITY ? <CommunityOffer /> : JOIN_IS_12_WEEK ? <TwelveWeekOffer /> : <MasterClassOffer />} />
              <Route path="/12-week-offer" element={JOIN_IS_COMMUNITY ? <CommunityOffer /> : <TwelveWeekOffer />} />
              <Route path="/12-weeks" element={JOIN_IS_COMMUNITY ? <CommunityOffer /> : <TwelveWeekOffer />} />
              <Route path="/community-confirm-3m" element={<CommunityConfirmation months={3} />} />
              <Route path="/start-week-confirmed" element={<StartWeekConfirmation />} />
              <Route path="/start-with-mini" element={<MiniWeekConfirmation />} />
              {/* Hidden test of 1 week with Mini (config/masterclass.ts, MINI_TEST). Not linked. */}
              <Route path="/mini-week-test" element={<MasterClass />} />
              <Route path="/mini-week-test/start" element={<MiniWeekConfirmation />} />
              <Route path="/12-week-confirm-group" element={<TwelveWeekConfirmation plan="group" />} />
              <Route path="/12-week-confirm-personalized" element={<TwelveWeekConfirmation plan="personalized" />} />
              <Route path="/12-week-confirm-group-flash" element={<TwelveWeekConfirmation plan="group" bonus />} />
              <Route path="/12-week-confirm-personalized-flash" element={<TwelveWeekConfirmation plan="personalized" bonus />} />
              <Route path="/join-personalized" element={<PersonalizedOffer />} />
              <Route path="/personalized-offer" element={<PersonalizedOffer />} />
              <Route path="/reg-confirm-ai-coach" element={<AiCoachPaymentConfirmation />} />
              <Route path="/6-month-offer" element={<SixMonthOffer />} />
              <Route path="/6-months" element={<SixMonthOffer />} />
              <Route path="/6-month-confirm" element={JOIN_IS_COMMUNITY ? <CommunityConfirmation months={6} /> : <SixMonthConfirmation />} />
              <Route path="/Join" element={JOIN_IS_COMMUNITY ? <CommunityOffer /> : JOIN_IS_12_WEEK ? <TwelveWeekOffer /> : <MasterClassOffer />} />
              <Route path="/masterclass-offer" element={JOIN_IS_COMMUNITY ? <CommunityOffer /> : JOIN_IS_12_WEEK ? <TwelveWeekOffer /> : <MasterClassOffer />} />
              <Route
                path="/join-21-day-weight-loss-challenge"
                element={<MasterClassOffer />}
              />
              <Route
                path="/14-Day-Yoga-Fat-Loss-Camp-int"
                element={<FatLossCampaignInt />}
              />
              <Route
                path="/healthy-life-by-sumit"
                element={<FourteenDayCampaign />}
              />

              <Route
                path="/reg-confirm-14wlyc"
                element={<RegistrationConfirm14WLYC />}
              />
              <Route
                path="/registration-confirm-14-day-yoga-fat-loss-camp"
                element={<RegistrationConfirm14WLYC />}
              />
              <Route
                path="/reg-confirm-14wlyc-int"
                element={<RegistrationConfirm14WLYCInt />}
              />
              <Route
                path="/registration-confirm-14-day-yoga-fat-loss-camp-int"
                element={<RegistrationConfirm14WLYCInt />}
              />
              <Route
                path="/reg-confirm-group-21wlyc-india"
                element={<RegistrationConfirm21WLYC />}
              />
              <Route
                path="/reg-confirm-group-7dfbdc-india"
                element={<RegistrationConfirm21WLYC />}
              />
              <Route
                path="/reg-confirm-group-7dfbdc-india"
                element={<RegistrationConfirm21WLYC />}
              />
              <Route
                path="/reg-confirm-21wlyc-global-uae"
                element={<RegistrationConfirm21WLYC isGlobal={true} />}
              />
              <Route
                path="/u21dwlc-group-registration-success-usa"
                element={<RegistrationConfirm21WLYC isGlobal={true} />}
              />
              <Route
                path="/12-week-Total-Body-Transformation-Program"
                element={<TransformationProgram />}
              />

              {/* India Route */}


              <Route
                path="/Ultimate-21-day-weight-loss-challenge-Start"
                element={<Ultimate21DayChallenge />}
              />

              <Route
                path="/7-Day-Full-Body-Detox-Challenge"
                element={<SevenDayDetoxChallenge />}
              />
              {/* UAE/Global Route */}
              <Route
                path="/global-21-day-weight-loss-challenge"
                element={<UaeGroupPersonalized />}
              />

              <Route
                path="/global-21-day-weight-loss-challenge-group"
                element={<Global21DayWeightLossChallenge />}
              />

              {/* International Route - Only accessible to USA and other countries */}
              <Route
                path="/international-21-day-weight-loss-challenge"
                element={
                  <InternationalRouteGuard>
                    <International21DayWeightLossChallenge />
                  </InternationalRouteGuard>
                }
              />

              {/* Other Routes */}
              <Route
                path="/21-day-total-body-transformation-program"
                element={<TwentyOneDayTotalBodyTransformationProgram />}
              />
              <Route path="/yoga-with-sumit" element={<YogaWithSumit />} />
              <Route
                path="/Lose-weight-with-vaishnavi"
                element={<Loseweightwithvaishnavi />}
              />
              <Route
                path="/Thank-You-lose-weight-with-vaishnavi"
                element={<ThankYouLoseWeightVaishnavi />}
              />
              <Route
                path="/reg-confirm-personalised-21wlyc-india"
                element={<U21DWLCPaymentConfirmation />}
              />
              <Route
                path="/u21dwlc-paymentconfirmation-global-uae"
                element={<U21DWLCPaymentConfirmation isGlobal={true} />}
              />
              <Route
                path="/u21dwlc-exclusive-registration-success-usa"
                element={<U21DWLCPaymentConfirmation isGlobal={true} />}
              />
              <Route
                path="/join-svastha-community"
                element={<JoinSvasthaCommunity />}
              />

              <Route
                path="/get-transformed"
                element={<JoinSvasthaCommunityUSA />}
              />

              <Route
                path="/joins-svastha-community"
                element={<JoinsSvasthaCommunity />}
              />

              {/* Catch-all */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </CountryProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;