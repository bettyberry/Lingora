"use client";

import {
  Briefcase,
  FileText,
  Globe,
  Headphones,
  Keyboard,
  MessageCircle,
  Mic,
  Send,
  Sparkles,
  Volume2,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

interface PreviewTurn {
  role: "assistant" | "user";
  text: string;
  gentleCorrection?: string | null;
  explanationEn?: string;
  explanationAm?: string;
}

const PREVIEW_SCENARIOS: ReadonlyArray<{
  id: string;
  label: string;
  partnerName: string;
  partnerRole: string;
  turns: PreviewTurn[];
}> = [
  {
    id: "interview",
    label: "Job Interview",
    partnerName: "Daniel",
    partnerRole: "Interview Partner",
    turns: [
      {
        role: "assistant",
        text: "Take your time—this is a relaxed space to practise. Could you tell me a little about a project or role you enjoyed recently?",
      },
      {
        role: "user",
        text: "Thank you. Last year I am work with a small team to build a clinic booking website, and I helped organize our testing.",
      },
      {
        role: "assistant",
        text: "That sounds like meaningful teamwork, especially organizing testing. What was one challenge your team solved together?",
        gentleCorrection:
          'Gentle tip: Since it was last year, you can say "Last year I worked with a small team..."',
        explanationEn:
          'Use past tense ("worked") for completed past projects.',
        explanationAm:
          'ባለፈው ዓመት ስለተጠናቀቀ ስራ ስናወራ "I am work" ሳይሆን "I worked" (past tense) እንጠቀማለን።',
      },
    ],
  },
  {
    id: "everyday",
    label: "Everyday Conversation",
    partnerName: "Selam",
    partnerRole: "Conversation Partner",
    turns: [
      {
        role: "assistant",
        text: "Hey! It is good to talk with you today. How has your week been going so far?",
      },
      {
        role: "user",
        text: "It has been busy with university classes, but I feel happy because I finished my essay.",
      },
      {
        role: "assistant",
        text: "Finishing an essay is always a great feeling! What topic did you write about, and how are you planning to rest this weekend?",
        gentleCorrection: null,
        explanationEn:
          'Very natural! "It has been busy..." sounds warm and fluent.',
        explanationAm:
          'በጣም ተፈጥሯዊ አገላለጽ ነው! "It has been busy..." ለንግግር በጣም ጥሩ ነው።',
      },
    ],
  },
];

interface SampleConversationPreviewProps {
  showMascot?: boolean;
  ctaHref?: string;
}

export function SampleConversationPreview({
  showMascot = false,
  ctaHref = "/practice",
}: SampleConversationPreviewProps) {
  const [selectedId, setSelectedId] = useState<string>("interview");
  const [explanationLang, setExplanationLang] = useState<"en" | "am">("en");
  const [draft, setDraft] = useState("");
  const [customReplies, setCustomReplies] = useState<Record<string, PreviewTurn[]>>({});

  const active =
    PREVIEW_SCENARIOS.find((item) => item.id === selectedId) ??
    PREVIEW_SCENARIOS[0]!;

  const turns = [...active.turns, ...(customReplies[active.id] ?? [])];

  function handleSpeak(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  }

  function handlePreviewSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    setCustomReplies((prev) => ({
      ...prev,
      [active.id]: [
        ...(prev[active.id] ?? []),
        { role: "user", text: trimmed },
      ],
    }));
    setDraft("");
  }

  return (
    <div className="relative pt-4">
      {showMascot ? (
        <div
          className="pointer-events-none absolute -top-9 right-6 z-20 hidden h-28 w-28 sm:block"
          aria-hidden="true"
        >
          <Image
            src="/images/lingora-owl-hero.png"
            alt=""
            fill
            sizes="112px"
            className="object-contain drop-shadow-[0_8px_16px_rgba(95,60,210,0.16)]"
          />
        </div>
      ) : null}

      <div className="relative overflow-hidden rounded-[28px] border border-[#E5DDF8] bg-white shadow-[0_14px_38px_rgba(107,76,230,0.09)]">
        {/* Top Scenario & Notes Toolbar */}
        <div className="flex flex-col gap-4 border-b border-[#EFEBF9] bg-[#FAF8FF]/80 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#653AE4]">
              <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
              Sample Conversation Experience
            </div>
            <h3 className="mt-0.5 text-lg font-extrabold text-[#1E1740]">
              {active.partnerName} · {active.partnerRole}
            </h3>
          </div>

          <div
            className={`flex flex-wrap items-center gap-2 ${
              showMascot ? "sm:pr-24" : ""
            }`}
          >
            {PREVIEW_SCENARIOS.map((item) => {
              const Icon = item.id === "interview" ? Briefcase : MessageCircle;
              const isSelected = active.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    isSelected
                      ? "bg-gradient-to-r from-[#653AE4] to-[#7448EC] text-white shadow-[0_4px_12px_rgba(101,58,228,0.25)]"
                      : "bg-[#EFEBF9] text-[#432C9E] hover:bg-[#E5DDF7]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setExplanationLang("am")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                explanationLang === "am"
                  ? "border-[#653AE4] bg-[#653AE4] text-white"
                  : "border-[#E3DAF7] bg-white text-[#453E63] hover:bg-[#F4EFFE]"
              }`}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              አማርኛ notes
            </button>

            <button
              type="button"
              onClick={() => setExplanationLang("en")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                explanationLang === "en"
                  ? "border-[#653AE4] bg-[#653AE4] text-white"
                  : "border-[#E3DAF7] bg-white text-[#453E63] hover:bg-[#F4EFFE]"
              }`}
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              English notes
            </button>
          </div>
        </div>

        {/* Chat Bubbles */}
        <div className="space-y-4 px-5 py-5 sm:px-7">
          {turns.map((turn, index) => {
            const isUser = turn.role === "user";
            return (
              <div
                key={index}
                className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
              >
                <div
                  className={`flex max-w-2xl items-end gap-2.5 ${
                    isUser ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  {/* Avatar */}
                  {isUser ? (
                    <div className="relative h-9 w-9 shrink-0">
                      <div className="relative h-9 w-9 overflow-hidden rounded-full border border-[#DCD4F6] bg-[#DFD3FC]">
                        <Image
                          src="/images/testimonial-sarah.svg"
                          alt=""
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                      <span
                        className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500"
                        aria-hidden="true"
                      />
                    </div>
                  ) : (
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DCD4F6] bg-[#EFEBF9] text-xs font-extrabold text-[#5B35D5]"
                      aria-hidden="true"
                    >
                      {active.partnerName[0]}
                    </div>
                  )}

                  {/* Label + Bubble + Audio Trigger */}
                  <div className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}>
                    <span className="mb-1 px-1 text-[11px] font-semibold text-[#5C567A]">
                      {isUser ? "You (Learner)" : active.partnerName}
                    </span>

                    <div
                      className={`flex items-center gap-2 ${
                        isUser ? "flex-row-reverse" : "flex-row"
                      }`}
                    >
                      <div
                        className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                          isUser
                            ? "rounded-br-xs bg-gradient-to-r from-[#653AE4] to-[#7B52EF] text-white shadow-[0_6px_16px_rgba(101,58,228,0.22)]"
                            : "rounded-bl-xs bg-[#EFEBF9] text-[#1E1740]"
                        }`}
                      >
                        {turn.text}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSpeak(turn.text)}
                        aria-label={`Listen to ${isUser ? "your" : active.partnerName}'s message`}
                        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#F4EFFE] text-[#653AE4] transition-colors hover:bg-[#E7DDFC]"
                      >
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>

                {!isUser &&
                (turn.gentleCorrection || turn.explanationEn || turn.explanationAm) ? (
                  <div className="ml-11 mt-2 max-w-xl rounded-2xl border border-[#E5DDF8] bg-[#FAF9FF] px-4 py-2.5 text-xs leading-relaxed text-[#432C9E]">
                    {turn.gentleCorrection ? (
                      <p className="font-semibold">{turn.gentleCorrection}</p>
                    ) : null}
                    <p className="mt-1 flex items-start gap-1.5 text-[#5C567A]">
                      <Sparkles
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#653AE4]"
                        aria-hidden="true"
                      />
                      <span>
                        {explanationLang === "am"
                          ? turn.explanationAm
                          : turn.explanationEn}
                      </span>
                    </p>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        {/* Bottom Interactive Preview Composer Bar */}
        <form
          onSubmit={handlePreviewSend}
          className="border-t border-[#EFEBF9] bg-[#FDFCFE] px-4 py-3 sm:px-6"
        >
          <div className="flex items-center gap-2 rounded-full border border-[#E5DDF8] bg-white p-1.5 shadow-[0_2px_10px_rgba(107,76,230,0.04)]">
            <Link
              href={ctaHref}
              aria-label="Open full conversation practice"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#653AE4] to-[#7D5FF0] text-white shadow-xs transition-transform hover:scale-105"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
            </Link>

            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Type your response or try a reply..."
              aria-label="Preview response input"
              className="min-w-0 flex-1 bg-transparent px-2 text-sm text-[#1E1740] placeholder:text-[#8E87AB] focus:outline-none"
            />

            <Link
              href={ctaHref}
              aria-label="Switch to full AI practice"
              className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#5C567A] hover:bg-[#F4EFFE] hover:text-[#653AE4] sm:flex"
            >
              <Keyboard className="h-4 w-4" aria-hidden="true" />
            </Link>

            <button
              type="submit"
              aria-label="Send preview message"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gradient-to-r from-[#653AE4] to-[#7D5FF0] text-white shadow-xs transition-transform hover:scale-105"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
