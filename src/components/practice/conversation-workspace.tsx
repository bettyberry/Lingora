"use client";

import {
  AlertCircle,
  ArrowLeft,
  BookmarkPlus,
  Check,
  CheckCircle2,
  HelpCircle,
  MicOff,
  Send,
  Sparkles,
  StopCircle,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button, LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatLevelLabel, getLanguageName } from "@/lib/constants/catalog";
import type {
  Assessment,
  Conversation,
  Message,
  SuggestedVocabularyItem,
} from "@/types/domain";

interface ConversationWorkspaceProps {
  initialConversation: Conversation;
  initialMessages: Message[];
  initialAssessment: Assessment | null;
  suggestedStarters: string[];
  partnerName: string;
  partnerRole: string;
}

export function ConversationWorkspace({
  initialConversation,
  initialMessages,
  initialAssessment,
  suggestedStarters,
  partnerName,
  partnerRole,
}: ConversationWorkspaceProps) {
  const [conversation, setConversation] = useState(initialConversation);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [assessment, setAssessment] = useState<Assessment | null>(
    initialAssessment
  );
  const [draft, setDraft] = useState("");
  const [requestExplanation, setRequestExplanation] = useState(false);
  const [sending, setSending] = useState(false);
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestedVocab, setSuggestedVocab] = useState<SuggestedVocabularyItem[]>([]);
  const [savedTerms, setSavedTerms] = useState<Record<string, boolean>>({});
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, assessment]);

  const isCompleted = conversation.status === "completed" || assessment !== null;
  const targetLangName = getLanguageName(conversation.targetLanguageCode);
  const explanationLangName = getLanguageName(
    conversation.explanationLanguageCode
  );
  const levelLabel = formatLevelLabel(conversation.difficultyLevel);
  const userTurnCount = messages.filter((m) => m.role === "user").length;
  const gentleTurnGoal = 5;
  const progressPercent = isCompleted
    ? 100
    : Math.min(100, Math.round((userTurnCount / gentleTurnGoal) * 100));

  async function handleSend(textOverride?: string) {
    const content = (textOverride ?? draft).trim();
    if (!content || sending || isCompleted) return;

    setError(null);
    setSending(true);
    try {
      const response = await fetch(
        `/api/conversations/${conversation.id}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content,
            requestExplanation,
          }),
        }
      );

      const data = (await response.json()) as {
        userMessage?: Message;
        assistantMessage?: Message;
        suggestedVocab?: SuggestedVocabularyItem[];
        error?: string;
      };

      if (!response.ok || !data.userMessage || !data.assistantMessage) {
        setError(data.error ?? "Could not send message.");
        return;
      }

      setMessages((prev) => [
        ...prev,
        data.userMessage!,
        data.assistantMessage!,
      ]);
      if (data.suggestedVocab?.length) {
        setSuggestedVocab(data.suggestedVocab);
      }
      if (!textOverride) {
        setDraft("");
      }
      setRequestExplanation(false);
    } catch {
      setError("Network error sending your message. Please try again.");
    } finally {
      setSending(false);
    }
  }

  async function handleEndConversation() {
    if (ending || isCompleted) return;
    setError(null);
    setEnding(true);
    try {
      const elapsedSeconds = Math.max(
        60,
        Math.round(
          (Date.now() - new Date(conversation.startedAt).getTime()) / 1000
        )
      );

      const response = await fetch(
        `/api/conversations/${conversation.id}/end`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ durationSeconds: elapsedSeconds }),
        }
      );

      const data = (await response.json()) as {
        assessment?: Assessment;
        error?: string;
      };

      if (!response.ok || !data.assessment) {
        setError(data.error ?? "Unable to generate session reflection.");
        return;
      }

      setConversation((prev) => ({
        ...prev,
        status: "completed",
      }));
      setAssessment(data.assessment);
    } catch {
      setError("Network error ending conversation.");
    } finally {
      setEnding(false);
    }
  }

  async function handleSaveVocab(item: SuggestedVocabularyItem) {
    if (savedTerms[item.term]) return;
    try {
      const response = await fetch("/api/vocabulary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          term: item.term,
          definition: item.definition,
          exampleSentence: item.exampleSentence,
          explanationLanguageCode: conversation.explanationLanguageCode,
          explanationTranslation: item.explanationNote || null,
          languageCode: conversation.targetLanguageCode,
          sourceConversationId: conversation.id,
        }),
      });

      if (response.ok) {
        setSavedTerms((prev) => ({ ...prev, [item.term]: true }));
      }
    } catch {
      // Non-blocking save
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Header matching reference AI Conversation screen */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/practice"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E6E0F8] bg-[#FAF9FF] text-[#432C9E] hover:bg-[#EFEBF9]"
              aria-label="Back to scenarios"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>

            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-[#E6E0F8] bg-[#EFEBF9]">
              <Image
                src="/images/lingora-owl-hero.png"
                alt=""
                fill
                sizes="40px"
                className="object-contain p-0.5"
              />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-[#1E1740]">
                  AI Conversation
                </h1>
                <span className="rounded-full bg-[#EFEBF9] px-2.5 py-0.5 text-[11px] font-semibold text-[#432C9E]">
                  {levelLabel}
                </span>
              </div>
              <p className="text-xs text-[#5C567A]">
                Chat with {partnerName} ({partnerRole}) · {conversation.title}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className="hidden items-center gap-1 rounded-full bg-[#F6F4FF] px-3 py-1.5 text-[11px] font-medium text-[#5C567A] sm:inline-flex"
              title="Voice mode is planned for Phase 4. Microphone is never accessed in text mode."
            >
              <MicOff className="h-3 w-3" aria-hidden="true" />
              Text mode
            </span>

            {!isCompleted ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleEndConversation}
                disabled={ending}
              >
                <StopCircle className="h-3.5 w-3.5 text-[#6B4CE6]" aria-hidden="true" />
                {ending ? "Wrapping up..." : "End session"}
              </Button>
            ) : (
              <LinkButton href="/practice" variant="outline" size="sm">
                New topic
              </LinkButton>
            )}
          </div>
        </div>

        <div className="mt-3.5 flex items-center gap-3">
          <div
            className="h-2 flex-1 overflow-hidden rounded-full bg-[#EFEBF9]"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Conversation session progress"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#6B4CE6] to-[#8C6FF7] transition-all duration-300"
              style={{ width: `${Math.max(8, progressPercent)}%` }}
            />
          </div>
          <span className="text-[11px] font-semibold text-[#5C567A]">
            {isCompleted
              ? "Reflected"
              : `${userTurnCount} / ${gentleTurnGoal} turns`}
          </span>
        </div>
      </Card>

      {/* Chat Messages */}
      <Card className="rounded-[26px] p-4 sm:p-6">
        <div
          className="max-h-[500px] space-y-4 overflow-y-auto pr-1"
          aria-live="polite"
          aria-label="Conversation messages"
        >
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
              >
                <div
                  className={`flex max-w-[88%] items-end gap-2.5 sm:max-w-[78%] ${
                    isUser ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  {isUser ? (
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#6B4CE6] to-[#8C6FF7] text-xs font-bold text-white"
                      aria-hidden="true"
                    >
                      You
                    </span>
                  ) : (
                    <span
                      className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-[#E6E0F8] bg-[#EFEBF9]"
                      aria-hidden="true"
                    >
                      <Image
                        src="/images/lingora-owl-hero.png"
                        alt=""
                        fill
                        sizes="32px"
                        className="object-contain p-0.5"
                      />
                    </span>
                  )}

                  <div
                    className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      isUser
                        ? "rounded-br-xs bg-gradient-to-r from-[#6B4CE6] to-[#7D5FF0] text-white shadow-xs"
                        : "rounded-bl-xs bg-[#EFEBF9] text-[#1E1740]"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>

                {!isUser && (msg.gentleCorrection || msg.explanationNote) ? (
                  <div className="ml-10 mt-2 max-w-[85%] rounded-2xl border border-[#DDD4F6] bg-[#FAF9FF] px-3.5 py-2.5 text-xs leading-relaxed text-[#432C9E]">
                    {msg.gentleCorrection ? (
                      <p className="font-semibold">{msg.gentleCorrection}</p>
                    ) : null}
                    {msg.explanationNote ? (
                      <p className="mt-1 flex items-start gap-1.5 text-[#5C567A]">
                        <Sparkles
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B4CE6]"
                          aria-hidden="true"
                        />
                        <span>{msg.explanationNote}</span>
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Suggested vocabulary */}
        {suggestedVocab.length > 0 && !isCompleted ? (
          <div className="mt-5 border-t border-[#EFEBF9] pt-4">
            <p className="text-xs font-semibold text-[#6B4CE6]">
              Useful phrases from this turn
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {suggestedVocab.map((item) => {
                const isSaved = Boolean(savedTerms[item.term]);
                return (
                  <div
                    key={item.term}
                    className="flex items-start justify-between gap-2 rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#1E1740]">{item.term}</p>
                      <p className="mt-0.5 text-[#5C567A]">{item.definition}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveVocab(item)}
                      disabled={isSaved}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer ${
                        isSaved
                          ? "bg-[#EFEBF9] text-[#6B4CE6]"
                          : "border border-[#DCD4F4] bg-white text-[#1E1740] hover:bg-[#EFEBF9]"
                      }`}
                    >
                      {isSaved ? (
                        <>
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Saved
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="h-3 w-3" aria-hidden="true" />
                          Save
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Suggested starters */}
        {!isCompleted && messages.length <= 2 && suggestedStarters.length > 0 ? (
          <div className="mt-5 border-t border-[#EFEBF9] pt-4">
            <p className="text-xs font-medium text-[#5C567A]">
              Suggested starters:
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {suggestedStarters.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => setDraft(starter)}
                  className="rounded-full border border-[#DCD4F4] bg-white px-3.5 py-1.5 text-left text-xs font-semibold text-[#432C9E] transition-colors hover:bg-[#EFEBF9] cursor-pointer"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {/* Composer */}
        {!isCompleted ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="mt-5 border-t border-[#EFEBF9] pt-4"
          >
            {error ? (
              <div
                role="alert"
                className="mb-3 flex items-start gap-2 rounded-2xl border border-[#D94A4A]/30 bg-[#D94A4A]/8 p-3 text-xs text-[#9B2C2C]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            <div className="flex items-end gap-2 rounded-[26px] border border-[#DDD4F6] bg-[#FAF9FF] p-2">
              <label htmlFor="message-input" className="sr-only">
                Write your reply in {targetLangName}
              </label>
              <textarea
                id="message-input"
                rows={2}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder={`Type in ${targetLangName}...`}
                className="flex-1 resize-none bg-transparent px-3 py-1.5 text-sm text-[#1E1740] placeholder:text-[#8E87AB] focus:outline-none"
              />

              <button
                type="submit"
                disabled={sending || !draft.trim()}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#6B4CE6] to-[#7D5FF0] text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-45 cursor-pointer"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-2.5 flex items-center justify-between px-1">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#5C567A]">
                <input
                  type="checkbox"
                  checked={requestExplanation}
                  onChange={(e) => setRequestExplanation(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-[#6B4CE6]"
                />
                <HelpCircle className="h-3.5 w-3.5 text-[#6B4CE6]" aria-hidden="true" />
                Explain this turn in {explanationLangName}
              </label>

              {sending ? (
                <span className="text-xs font-medium text-[#6B4CE6]">
                  {partnerName} is replying...
                </span>
              ) : null}
            </div>
          </form>
        ) : null}
      </Card>

      {/* End-of-Session Reflection */}
      {assessment ? (
        <Card tone="sand" className="p-6 sm:p-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-[#6B4CE6]" aria-hidden="true" />
              <div>
                <h2 className="text-2xl font-bold text-[#1E1740]">
                  Session Reflection
                </h2>
                <p className="text-sm text-[#5C567A]">
                  {assessment.encouragementSummary}
                </p>
              </div>
            </div>
            <LinkButton href="/vocabulary" variant="outline" size="sm">
              Vocabulary notebook
            </LinkButton>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#E6E0F8] bg-white p-5">
              <h3 className="text-sm font-bold text-[#1E1740]">
                What you did well
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-[#453E63]">
                {assessment.whatWentWell.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6B4CE6]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#E6E0F8] bg-white p-5">
              <h3 className="text-sm font-bold text-[#1E1740]">
                Better alternative expressions
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm">
                {assessment.betterExpressions.map((expr, idx) => (
                  <li key={idx} className="rounded-xl bg-[#FAF9FF] p-3">
                    <p className="text-xs font-semibold text-[#6B4CE6]">
                      {expr.context}
                    </p>
                    <p className="mt-1 font-bold text-[#1E1740]">
                      “{expr.naturalPhrase}”
                    </p>
                    <p className="mt-1 text-xs text-[#5C567A]">
                      {expr.whyItHelps}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#E6E0F8] bg-white p-5">
              <h3 className="text-sm font-bold text-[#1E1740]">
                Gentle notes on key mistakes
              </h3>
              {assessment.importantMistakes.length === 0 ? (
                <p className="mt-3 text-sm text-[#5C567A]">
                  Nothing stood out as blocking understanding—your ideas came through
                  clearly.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5 text-sm">
                  {assessment.importantMistakes.map((mistake, idx) => (
                    <li key={idx} className="rounded-xl bg-[#FAF9FF] p-3">
                      <p className="text-xs text-[#5C567A]">
                        You wrote: <span className="italic">{mistake.original}</span>
                      </p>
                      <p className="mt-1 font-bold text-[#1E1740]">
                        {mistake.gentleNote}
                      </p>
                      <p className="mt-1 text-xs text-[#5C567A]">
                        {mistake.explanation}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-[#E6E0F8] bg-white p-5">
              <h3 className="text-sm font-bold text-[#1E1740]">
                Grammar suggestions &amp; next step
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-[#453E63]">
                {assessment.grammarSuggestions.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FFB020]" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 rounded-xl bg-[#EFEBF9] p-3.5 text-xs text-[#432C9E]">
                <p className="font-bold">Recommended next practice</p>
                <p className="mt-1 leading-relaxed">
                  {assessment.recommendedNextActivity}
                </p>
              </div>
            </div>
          </div>

          {assessment.newVocabulary.length > 0 ? (
            <div className="mt-5 rounded-2xl border border-[#E6E0F8] bg-white p-5">
              <h3 className="text-sm font-bold text-[#1E1740]">
                New vocabulary to keep
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {assessment.newVocabulary.map((vocab) => {
                  const isSaved = Boolean(savedTerms[vocab.term]);
                  return (
                    <div
                      key={vocab.term}
                      className="flex flex-col justify-between rounded-2xl border border-[#E8E2FA] bg-[#FAF9FF] p-4"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#1E1740]">
                          {vocab.term}
                        </p>
                        <p className="mt-1 text-xs text-[#453E63]">
                          {vocab.definition}
                        </p>
                        <p className="mt-1.5 text-xs italic text-[#5C567A]">
                          “{vocab.exampleSentence}”
                        </p>
                        {vocab.explanationNote ? (
                          <p className="mt-1.5 text-xs font-medium text-[#6B4CE6]">
                            {vocab.explanationNote}
                          </p>
                        ) : null}
                      </div>
                      <div className="mt-3">
                        <Button
                          type="button"
                          variant={isSaved ? "secondary" : "outline"}
                          size="sm"
                          disabled={isSaved}
                          onClick={() => handleSaveVocab(vocab)}
                        >
                          {isSaved ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Saved
                            </>
                          ) : (
                            <>
                              <BookmarkPlus
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Save word
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
            <Link href="/dashboard" className="font-semibold text-[#6B4CE6] hover:underline">
              ← Return to Home
            </Link>
            <LinkButton href="/practice">Start a new conversation</LinkButton>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
