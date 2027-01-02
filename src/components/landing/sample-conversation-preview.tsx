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
import { useUserAvatar } from "@/components/providers/user-avatar-provider";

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
  partnerAvatar: string;
  turns: PreviewTurn[];
}> = [
    {
      id: "interview",
      label: "Job Interview",
      partnerName: "Daniel",
      partnerRole: "Interview Partner",
      partnerAvatar: "/images/avatars/daniel.jpg",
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
      partnerAvatar: "/images/avatars/selam.jpg",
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
  heading?: string;
  subheading?: string;
  userAvatarSrc?: string;
  userInitials?: string;
}

export function SampleConversationPreview({
  showMascot = false,
  ctaHref = "/practice",
  heading,
  subheading,
  userAvatarSrc = "/images/avatars/profile-default.jpg",
  userInitials = "Y",
}: SampleConversationPreviewProps) {
  const { avatarDataUrl } = useUserAvatar();
  const [selectedId, setSelectedId] = useState<string>("interview");
  const [explanationLang, setExplanationLang] = useState<"en" | "am">("en");
  const [draft, setDraft] = useState("");
  const [customReplies, setCustomReplies] = useState<
    Record<string, PreviewTurn[]>
  >({});
  const [userAvatarError, setUserAvatarError] = useState(false);

  const resolvedUserAvatar = avatarDataUrl || userAvatarSrc;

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

  const hasBanner = Boolean(heading || subheading || showMascot);

  return (
    <div className="relative overflow-hidden rounded-[28px] border border-[#E6DFFB] bg-gradient-to-br from-[#F4F0FE] via-[#FAF8FF] to-[#EDE6FD] p-3 shadow-[0_14px_38px_rgba(107,76,230,0.08)] sm:p-5">
      {/* Soft decorative lavender clouds behind the owl */}
      <div
        className="pointer-events-none absolute -right-10 -top-10 h-44 w-72 rounded-full bg-[#E3D8FC]/65 blur-2xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute right-24 top-8 h-24 w-40 rounded-full bg-white/75 blur-lg"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute right-4 top-14 h-20 w-44 rounded-full bg-[#DDD0FC]/60 blur-md"
        aria-hidden="true"
      />

      {/* Top Banner Heading + Peeking Lingora Owl */}
      {hasBanner ? (
        <div
          className={`relative flex items-end justify-between gap-4 px-2 ${showMascot ? "min-h-[88px] pb-3 pt-2 sm:min-h-[104px] sm:px-3" : "pb-4 pt-1 sm:px-3"
            }`}
        >
          <div className="relative z-10 max-w-xl pb-1">
            {heading ? (
              <h2 className="text-xl font-extrabold tracking-tight text-[#1E1740] sm:text-[26px]">
                {heading}
              </h2>
            ) : null}
            {subheading ? (
              <p className="mt-1 text-xs text-[#5C567A] sm:text-sm">
                {subheading}
              </p>
            ) : null}
            <Link
              href={ctaHref}
              className="mt-2 inline-flex items-center text-xs font-semibold text-[#653AE4] hover:underline sm:hidden"
            >
              Open practice →
            </Link>
          </div>

          {showMascot ? (
            <div
              className="pointer-events-none absolute -bottom-7 right-2 z-0 hidden h-36 w-36 sm:block md:right-8 md:h-40 md:w-40"
              aria-hidden="true"
            >
              <Image
                src="/images/lingora-owl-hero.png"
                alt="Lingora owl mascot wearing headphones"
                fill
                sizes="160px"
                className="object-contain object-bottom drop-shadow-[0_10px_20px_rgba(95,60,210,0.18)]"
              />
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Main White Chat Surface */}
      <div className="relative z-10 overflow-hidden rounded-[24px] border border-[#E3DAF7] bg-white shadow-[0_12px_34px_rgba(101,58,228,0.09)]">
        {/* Top Scenario & Notes Toolbar */}
        <div className="flex flex-col gap-3.5 border-b border-[#EFEBF9] bg-[#FAF9FF]/90 px-4 py-4 sm:px-6 xl:flex-row xl:items-center xl:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5B37E5]">
              <Headphones className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Sample Conversation Experience</span>
            </div>
            <h3 className="mt-0.5 text-lg font-extrabold tracking-tight text-[#1E1740]">
              {active.partnerName} · {active.partnerRole}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PREVIEW_SCENARIOS.map((item) => {
              const Icon = item.id === "interview" ? Briefcase : MessageCircle;
              const isSelected = active.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-all ${isSelected
                    ? "bg-gradient-to-r from-[#5D36DC] to-[#7B52EF] text-white shadow-[0_6px_16px_rgba(101,58,228,0.28)]"
                    : "border border-[#E5DDF7] bg-[#F2EEFC] text-[#3B2A7A] hover:bg-[#E7DFFB]"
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
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all ${explanationLang === "am"
                ? "border-[#5D36DC] bg-[#5D36DC] text-white shadow-[0_4px_12px_rgba(101,58,228,0.22)]"
                : "border-[#E3DAF7] bg-[#F8F6FE] text-[#3B2A7A] hover:bg-[#EFEBF9]"
                }`}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              አማርኛ notes
            </button>

            <button
              type="button"
              onClick={() => setExplanationLang("en")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all ${explanationLang === "en"
                ? "border-[#5D36DC] bg-[#5D36DC] text-white shadow-[0_4px_12px_rgba(101,58,228,0.22)]"
                : "border-[#E3DAF7] bg-[#F8F6FE] text-[#3B2A7A] hover:bg-[#EFEBF9]"
                }`}
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              English notes
            </button>
          </div>
        </div>

        {/* Chat Bubbles */}
        <div className="space-y-5 px-4 py-6 sm:px-7">
          {turns.map((turn, index) => {
            const isUser = turn.role === "user";
            return (
              <div
                key={index}
                className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
              >
                <div
                  className={`flex max-w-[96%] items-end gap-2 sm:max-w-2xl sm:gap-3 ${isUser ? "flex-row-reverse" : "flex-row"
                    }`}
                >
                  {/* Avatar */}
                  {isUser ? (
                    <div className="relative h-9 w-9 shrink-0 sm:h-11 sm:w-11">
                      {!userAvatarError ? (
                        <div className="relative h-9 w-9 overflow-hidden rounded-full border-2 border-[#E6DFFB] bg-[#EFEBF9] sm:h-11 sm:w-11">
                          <Image
                            src={resolvedUserAvatar}
                            alt="Your profile picture"
                            fill
                            sizes="44px"
                            unoptimized={resolvedUserAvatar.startsWith("data:")}
                            onError={() => setUserAvatarError(true)}
                            className="object-cover object-top"
                          />
                        </div>
                      ) : (
                        <span
                          aria-hidden="true"
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#653AE4] to-[#8C6FF7] text-xs font-bold text-white sm:h-11 sm:w-11 sm:text-sm"
                        >
                          {userInitials}
                        </span>
                      )}
                      <span
                        className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500 sm:h-3 sm:w-3"
                        aria-hidden="true"
                      />
                    </div>
                  ) : (
                    <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border-2 border-[#E6DFFB] bg-[#EFEBF9] sm:h-11 sm:w-11">
                      <Image
                        src={active.partnerAvatar}
                        alt={active.partnerName}
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    </div>
                  )}

                  {/* Label + Bubble + Audio Trigger */}
                  <div
                    className={`flex min-w-0 flex-col ${isUser ? "items-end" : "items-start"}`}
                  >
                    <span className="mb-1 px-1 text-xs font-bold text-[#4A3599]">
                      {isUser ? "You (Learner)" : active.partnerName}
                    </span>

                    <div
                      className={`flex min-w-0 items-center gap-1.5 sm:gap-2.5 ${isUser ? "flex-row-reverse" : "flex-row"
                        }`}
                    >
                      <div
                        className={`min-w-0 break-words rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed sm:px-5 sm:py-3.5 sm:text-sm ${isUser
                          ? "rounded-tr-xs bg-gradient-to-r from-[#5D36DC] to-[#7B52EF] text-white shadow-[0_8px_20px_rgba(101,58,228,0.24)]"
                          : "rounded-tl-xs bg-[#EEE9FC] text-[#1E1740]"
                          }`}
                      >
                        {turn.text}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSpeak(turn.text)}
                        aria-label={`Listen to ${isUser ? "your" : active.partnerName}'s message`}
                        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#F1ECFC] text-[#653AE4] transition-colors hover:bg-[#E5DCFC] sm:h-9 sm:w-9"
                      >
                        <Volume2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>

                {!isUser &&
                  (turn.gentleCorrection ||
                    turn.explanationEn ||
                    turn.explanationAm) ? (
                  <div className="ml-0 mt-2.5 w-full max-w-xl rounded-2xl border border-[#E5DDF8] bg-[#FAF8FF] px-3.5 py-2.5 text-xs leading-relaxed text-[#432C9E] sm:ml-14 sm:w-auto sm:px-4">
                    {turn.gentleCorrection ? (
                      <p className="font-semibold">{turn.gentleCorrection}</p>
                    ) : null}
                    <p className="mt-1 flex items-start gap-1.5 text-[#5C567A]">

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
          className="border-t border-[#EFEBF9] bg-[#FDFCFE] px-4 py-3.5 sm:px-6"
        >
          <div className="flex items-center gap-2.5 rounded-full border border-[#E4DCF7] bg-[#F6F3FC] p-1.5 shadow-[inset_0_1px_2px_rgba(101,58,228,0.04)]">
            <Link
              href={ctaHref}
              aria-label="Open full voice conversation practice"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#5D36DC] to-[#7B52EF] text-white shadow-[0_4px_12px_rgba(101,58,228,0.3)] transition-transform hover:scale-105"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
            </Link>

            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Type your response or speak..."
              aria-label="Preview response input"
              className="min-w-0 flex-1 bg-transparent px-2 text-sm text-[#1E1740] placeholder:text-[#8E87AB] focus:outline-none"
            />

            <Link
              href={ctaHref}
              aria-label="Switch to full AI practice"
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#5B37E5] transition-colors hover:bg-[#EAE3FC] sm:flex"
            >
              <Keyboard className="h-4 w-4" aria-hidden="true" />
            </Link>

            <button
              type="submit"
              aria-label="Send preview message"
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-[#5D36DC] to-[#7B52EF] text-white shadow-[0_4px_12px_rgba(101,58,228,0.28)] transition-transform hover:scale-105"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
