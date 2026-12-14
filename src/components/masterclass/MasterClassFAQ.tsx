import { useMemo, useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { detectPlatform, openChat } from "@/lib/chat";
import { InstagramGlyph, MessengerGlyph } from "./ChatGlyphs";
import { MASTERCLASS, PRICING } from "@/config/masterclass";

const FAQS = [
  // 15 Dec 2026: the questions people ask first (live? recording? Zoom link?)
  // lead; the health-condition answer moved down. Wording unchanged.
  {
    question: "Is this really live, or a recording?",
    answer: `Really live. Sumit runs the session himself on Zoom on the date you pick when you register, and the last stretch is an open Q&A where you can ask about your own situation.`,
  },
  {
    question: "What if I can't attend live?",
    answer:
      "Register anyway. The recording is sent to everyone who registers, so you can watch when it suits you. The live Q&A is the part worth showing up for, but you won't lose the content.",
  },
  {
    question: "How do I get the Zoom link?",
    answer:
      "It comes on WhatsApp and email 15 minutes before the class starts, to the WhatsApp number and email you register with, so please use ones you actually check. You'll get reminders before the session too.",
  },
  {
    question: "I've never fasted before. Can I still join?",
    answer:
      "Yes. The session is built for beginners. Sumit starts from what fasting actually is and how to do it safely around normal Indian meal timings — no prior experience needed.",
  },
  {
    question: "Will the diet be expensive or hard to cook?",
    answer:
      "It's daal, chawal, roti and sabji — food already in your kitchen, cooked the way your family already eats. No supplements, no imported ingredients, no cooking a separate meal for yourself.",
  },
  {
    question: "Do I need to know yoga already?",
    answer:
      "No. Our teachers run the classes for complete beginners and give an easier version of every posture. If you can stand up and sit down, you can start. You practise at home on Zoom — no gym, no equipment.",
  },
  {
    question:
      "I have a health condition. Can I still join?",
    answer:
      "Yes, you can join the session. The registration form asks about your health, and that answer reaches our dietitian team before the session.\n\nTwo things to be clear about: nothing here asks you to stop or change any medication, and this is nutrition, fasting and yoga guidance, not medical treatment. Keep taking what your doctor prescribed and keep them in the loop. If you are pregnant, or under care for a serious condition, please check with your doctor first.",
  },
  {
    question: "Will you try to sell me something at the end?",
    answer:
      "Yes — and it's fair that you know beforehand. In the last few minutes Sumit explains the 12-week plans and how to join them. You are under no obligation. Plenty of people take the plan from the session, follow it on their own, and get results. That's a perfectly good outcome and the plan is yours either way.",
  },
  {
    question: `Why charge ${PRICING.price} if it's a master class?`,
    answer:
      "Because a free room fills up with people who never turn up. The token fee means everyone in the session actually wants to change something — which makes the Q&A sharper and the group stronger. It also keeps the class small enough that questions get answered.",
  },
  {
    question: "I live outside India. Can I join?",
    answer: `Yes. Pick the date that suits your time zone when you register — there are morning and evening classes — and everyone gets the recording. The live yoga classes run on India time, and many of our members abroad join the morning slot or use the recordings.`,
  },
];

export const MasterClassFAQ = () => {
  const platform = useMemo(detectPlatform, []);
  const [copied, setCopied] = useState(false);
  const isFacebook = platform === "facebook";

  const handleChat = async () => {
    const didCopy = await openChat(platform);
    if (didCopy) {
      setCopied(true);
      setTimeout(() => setCopied(false), 5000);
    }
  };

  return (
    <section className="bg-[#f5f7f0] px-4 py-20 md:py-28">
      <div className="container mx-auto max-w-3xl">
        <div style={{ height: '3rem' }} />
        <h2 className="mb-8 text-center text-2xl font-extrabold text-gray-900 md:mb-10 md:text-4xl">
          Questions people ask
        </h2>

        <Accordion type="single" collapsible className="space-y-0">
          {FAQS.map((faq, idx) => (
            <AccordionItem
              key={idx}
              value={`item-${idx}`}
              className="border-b border-gray-300 py-2"
            >
              <AccordionTrigger className="text-left text-sm font-medium text-gray-800 hover:text-gray-950 hover:no-underline md:text-base">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="whitespace-pre-line pt-1 text-sm leading-relaxed text-gray-600 md:text-base">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        <div className="mt-14 text-center">
          <p className="text-lg italic text-gray-600">Still have a question?</p>
          <p className="mb-6 text-lg italic text-gray-600">
            Message us on {isFacebook ? "Messenger" : "Instagram"}
          </p>

          <Button
            onClick={handleChat}
            className={`no-heartbeat mx-auto flex items-center gap-2.5 rounded-full px-10 py-6 text-base font-semibold text-white shadow-lg transition-all hover:scale-[1.03] ${isFacebook
              ? "bg-gradient-to-r from-[#0084FF] to-[#0064E0]"
              : "bg-gradient-to-r from-[#F58529] via-[#DD2A7B] to-[#8134AF]"
              }`}
          >
            {isFacebook ? (
              <MessengerGlyph className="h-5 w-5" />
            ) : (
              <InstagramGlyph className="h-5 w-5" />
            )}
            Chat with us
          </Button>

          {copied && (
            <p className="mt-3 text-xs font-medium text-emerald-700">
              Message copied — just paste it in the chat.
            </p>
          )}
        </div>
      </div>

      <div style={{ height: '3rem' }} />
    </section>
  );
};
