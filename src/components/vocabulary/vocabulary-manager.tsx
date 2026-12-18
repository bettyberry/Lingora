"use client";

import {
  AlertCircle,
  BookOpen,
  Check,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import Image from "next/image";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { UserVocabularyEntry, VocabularyStatus } from "@/types/domain";

interface VocabularyManagerProps {
  initialEntries: UserVocabularyEntry[];
  explanationLanguageCode: string;
  previewMode?: boolean;
}

const FALLBACK_DISTRACTORS = [
  "To pause briefly before answering in a meeting",
  "A polite way to ask for directions on foot",
  "Sharing a quick update with your team",
];

export function VocabularyManager({
  initialEntries,
  explanationLanguageCode,
  previewMode = false,
}: VocabularyManagerProps) {
  const [entries, setEntries] = useState<UserVocabularyEntry[]>(initialEntries);
  const [filter, setFilter] = useState<"all" | VocabularyStatus>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialEntries[0]?.id ?? null
  );
  const [studyMode, setStudyMode] = useState<"none" | "flashcards" | "quiz">("none");
  const [reviewIndex, setReviewIndex] = useState(0);
  const [showDefinition, setShowDefinition] = useState(false);

  // Quiz state
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [quizChecked, setQuizChecked] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [term, setTerm] = useState("");
  const [definition, setDefinition] = useState("");
  const [exampleSentence, setExampleSentence] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((item) => {
      const matchesTab = filter === "all" || item.status === filter;
      const matchesSearch =
        !q ||
        item.vocabulary.term.toLowerCase().includes(q) ||
        item.vocabulary.definition.toLowerCase().includes(q);
      return matchesTab && matchesSearch;
    });
  }, [entries, filter, searchQuery]);

  const featuredEntry =
    filtered.find((e) => e.id === selectedId) ?? filtered[0] ?? null;

  const reviewQueue = entries.filter((e) => e.status !== "learned");
  const activeReviewCard = reviewQueue[reviewIndex] ?? entries[0] ?? null;

  const quizOptions = useMemo(() => {
    if (!activeReviewCard) return [];
    const correct = activeReviewCard.vocabulary.definition;
    const otherDefs = entries
      .filter((e) => e.id !== activeReviewCard.id)
      .map((e) => e.vocabulary.definition);

    const pool = [...new Set([...otherDefs, ...FALLBACK_DISTRACTORS])]
      .filter((def) => def !== correct)
      .slice(0, 2);

    // Deterministic order based on term length so options don't jump on re-render
    const combined = [correct, ...pool];
    const shift = activeReviewCard.vocabulary.term.length % combined.length;
    return [...combined.slice(shift), ...combined.slice(0, shift)];
  }, [activeReviewCard, entries]);

  async function handleAddWord(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!term.trim() || !definition.trim() || !exampleSentence.trim()) {
      setError("Please fill in the word, meaning, and an example sentence.");
      return;
    }

    if (previewMode) {
      const now = new Date().toISOString();
      const newEntry: UserVocabularyEntry = {
        id: `preview-vocab-${Date.now()}`,
        userId: "preview-user",
        vocabularyId: `vocab-${Date.now()}`,
        sourceConversationId: null,
        status: "saved",
        personalNote: null,
        reviewCount: 0,
        lastReviewedAt: null,
        learnedAt: null,
        createdAt: now,
        updatedAt: now,
        vocabulary: {
          id: `vocab-${Date.now()}`,
          languageCode: "en",
          term: term.trim(),
          partOfSpeech: null,
          definition: definition.trim(),
          exampleSentence: exampleSentence.trim(),
          explanationLanguageCode,
          explanationTranslation: note.trim() || null,
          createdAt: now,
        },
      };
      setEntries((prev) => [newEntry, ...prev]);
      setSelectedId(newEntry.id);
      setTerm("");
      setDefinition("");
      setExampleSentence("");
      setNote("");
      setShowAddForm(false);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/vocabulary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          term: term.trim(),
          definition: definition.trim(),
          exampleSentence: exampleSentence.trim(),
          explanationLanguageCode,
          explanationTranslation: note.trim() || null,
          languageCode: "en",
        }),
      });

      const data = (await response.json()) as { id?: string; error?: string };
      if (!response.ok) {
        setError(data.error ?? "Unable to save this phrase.");
        return;
      }

      const refreshed = await fetch("/api/vocabulary");
      if (refreshed.ok) {
        const listData = (await refreshed.json()) as {
          entries: UserVocabularyEntry[];
        };
        setEntries(listData.entries);
        if (data.id) setSelectedId(data.id);
      }

      setTerm("");
      setDefinition("");
      setExampleSentence("");
      setNote("");
      setShowAddForm(false);
    } catch {
      setError("Network error saving vocabulary.");
    } finally {
      setSubmitting(false);
    }
  }

  async function updateStatus(id: string, status: VocabularyStatus) {
    if (previewMode) {
      setEntries((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status,
                reviewCount: item.reviewCount + 1,
                learnedAt: status === "learned" ? new Date().toISOString() : null,
              }
            : item
        )
      );
      return;
    }

    const response = await fetch(`/api/vocabulary/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });

    if (response.ok) {
      setEntries((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status,
                reviewCount: item.reviewCount + 1,
                learnedAt: status === "learned" ? new Date().toISOString() : null,
              }
            : item
        )
      );
    }
  }

  async function handleDelete(id: string) {
    if (previewMode) {
      setEntries((prev) => prev.filter((item) => item.id !== id));
      return;
    }

    const response = await fetch(`/api/vocabulary/${id}`, {
      method: "DELETE",
    });
    if (response.ok) {
      setEntries((prev) => prev.filter((item) => item.id !== id));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B4CE6]"
            aria-hidden="true"
          />
          <label htmlFor="vocab-search" className="sr-only">
            Search vocabulary
          </label>
          <input
            id="vocab-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search words..."
            className="w-full rounded-full border border-[#E6E0F8] bg-white py-2.5 pl-10 pr-4 text-sm text-[#1E1740] placeholder:text-[#8E87AB]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {entries.length > 0 ? (
            <>
              <Button
                type="button"
                variant={studyMode === "quiz" ? "primary" : "secondary"}
                size="sm"
                onClick={() => {
                  setStudyMode((prev) => (prev === "quiz" ? "none" : "quiz"));
                  setReviewIndex(0);
                  setSelectedChoice(null);
                  setQuizChecked(false);
                }}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {studyMode === "quiz" ? "Close quiz" : "Practice Quiz"}
              </Button>

              {reviewQueue.length > 0 ? (
                <Button
                  type="button"
                  variant={studyMode === "flashcards" ? "primary" : "outline"}
                  size="sm"
                  onClick={() => {
                    setStudyMode((prev) =>
                      prev === "flashcards" ? "none" : "flashcards"
                    );
                    setReviewIndex(0);
                    setShowDefinition(false);
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  {studyMode === "flashcards"
                    ? "Close cards"
                    : `Review (${reviewQueue.length})`}
                </Button>
              ) : null}
            </>
          ) : null}

          <Button
            type="button"
            size="sm"
            onClick={() => setShowAddForm((prev) => !prev)}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add word
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "all", label: `All (${entries.length})` },
            {
              id: "saved",
              label: `Saved (${entries.filter((e) => e.status === "saved").length})`,
            },
            {
              id: "reviewing",
              label: `Review (${entries.filter((e) => e.status === "reviewing").length})`,
            },
            {
              id: "learned",
              label: `Learned (${entries.filter((e) => e.status === "learned").length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              filter === tab.id
                ? "bg-[#6B4CE6] text-white"
                : "border border-[#E6E0F8] bg-white text-[#453E63] hover:bg-[#EFEBF9]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Owl-Guided Practice Quiz matching reference quiz card */}
      {studyMode === "quiz" && activeReviewCard ? (
        <Card className="mx-auto max-w-md rounded-[28px] p-6">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStudyMode("none")}
              aria-label="Close quiz"
              className="text-[#5C567A] hover:text-[#1E1740] cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#EFEBF9]">
              <div
                className="h-full rounded-full bg-[#6B4CE6] transition-all duration-300"
                style={{
                  width: `${Math.round(
                    ((reviewIndex + 1) / Math.max(1, reviewQueue.length || entries.length)) *
                      100
                  )}%`,
                }}
              />
            </div>
            <span className="text-xs font-bold text-[#6B4CE6]">
              {reviewIndex + 1}/{reviewQueue.length || entries.length}
            </span>
          </div>

          <div className="mt-5 flex items-center gap-4">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-[#E6E0F8] bg-[#EFEBF9]">
              <Image
                src="/images/lingora-owl-hero.png"
                alt=""
                fill
                className="object-contain p-1"
              />
            </div>
            <div className="rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] px-4 py-3 text-xs leading-relaxed text-[#1E1740]">
              <p className="font-bold text-[#6B4CE6]">Great!</p>
              <p className="mt-0.5">
                Choose the meaning for{" "}
                <strong className="font-bold">“{activeReviewCard.vocabulary.term}”</strong>
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            {quizOptions.map((option) => {
              const isPicked = selectedChoice === option;
              const isCorrect = option === activeReviewCard.vocabulary.definition;
              let optionClass =
                "border-[#E6E0F8] bg-white text-[#1E1740] hover:bg-[#FAF9FF]";

              if (quizChecked) {
                if (isCorrect) {
                  optionClass =
                    "border-[#6B4CE6] bg-[#6B4CE6] text-white";
                } else if (isPicked) {
                  optionClass =
                    "border-[#FFB020] bg-[#FFF4D6] text-[#1E1740]";
                }
              } else if (isPicked) {
                optionClass = "border-[#6B4CE6] bg-[#EFEBF9] text-[#432C9E]";
              }

              return (
                <button
                  key={option}
                  type="button"
                  disabled={quizChecked}
                  onClick={() => setSelectedChoice(option)}
                  className={`w-full rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-colors cursor-pointer ${optionClass}`}
                >
                  {option}
                </button>
              );
            })}
          </div>

          {quizChecked ? (
            <div className="mt-4 rounded-2xl bg-[#EFEBF9] px-4 py-3 text-xs text-[#432C9E]">
              {selectedChoice === activeReviewCard.vocabulary.definition
                ? "Nice! That matches naturally."
                : `Here is a quick reminder: "${activeReviewCard.vocabulary.definition}"`}
            </div>
          ) : null}

          <div className="mt-5">
            {!quizChecked ? (
              <Button
                type="button"
                size="lg"
                className="w-full"
                disabled={!selectedChoice}
                onClick={async () => {
                  setQuizChecked(true);
                  if (selectedChoice === activeReviewCard.vocabulary.definition) {
                    await updateStatus(activeReviewCard.id, "learned");
                  }
                }}
              >
                Check
              </Button>
            ) : (
              <Button
                type="button"
                size="lg"
                className="w-full"
                onClick={() => {
                  const poolLen = Math.max(
                    1,
                    reviewQueue.length > 0 ? reviewQueue.length : entries.length
                  );
                  setReviewIndex((i) => (i + 1) % poolLen);
                  setSelectedChoice(null);
                  setQuizChecked(false);
                }}
              >
                Next phrase
              </Button>
            )}
          </div>
        </Card>
      ) : null}

      {/* Flashcard Review Mode */}
      {studyMode === "flashcards" && activeReviewCard ? (
        <Card tone="sand" className="p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#6B4CE6]">
              Flashcard review
            </span>
            <div className="h-2 flex-1 max-w-xs overflow-hidden rounded-full bg-white">
              <div
                className="h-full rounded-full bg-[#6B4CE6] transition-all duration-300"
                style={{
                  width: `${Math.round(
                    ((reviewIndex + 1) / Math.max(1, reviewQueue.length)) * 100
                  )}%`,
                }}
              />
            </div>
            <span className="text-xs font-bold text-[#1E1740]">
              {reviewIndex + 1} / {reviewQueue.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowDefinition((prev) => !prev)}
            className="mt-5 w-full rounded-[24px] border border-[#E6E0F8] bg-white p-8 text-center transition-colors hover:bg-[#FAF9FF] cursor-pointer"
          >
            <p className="text-3xl font-bold text-[#1E1740]">
              {activeReviewCard.vocabulary.term}
            </p>

            {showDefinition ? (
              <div className="mt-4 space-y-2 text-sm">
                <p className="font-medium text-[#453E63]">
                  {activeReviewCard.vocabulary.definition}
                </p>
                <p className="italic text-[#5C567A]">
                  “{activeReviewCard.vocabulary.exampleSentence}”
                </p>
                {activeReviewCard.vocabulary.explanationTranslation ? (
                  <p className="text-xs font-semibold text-[#6B4CE6]">
                    {activeReviewCard.vocabulary.explanationTranslation}
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="mt-3 text-xs font-semibold text-[#6B4CE6]">
                Tap card to reveal meaning &amp; example
              </p>
            )}
          </button>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={async () => {
                await updateStatus(activeReviewCard.id, "reviewing");
                setShowDefinition(false);
                setReviewIndex((i) =>
                  reviewQueue.length > 0 ? (i + 1) % reviewQueue.length : 0
                );
              }}
            >
              Keep practising
            </Button>
            <Button
              type="button"
              size="md"
              onClick={async () => {
                await updateStatus(activeReviewCard.id, "learned");
                setShowDefinition(false);
                setReviewIndex(0);
              }}
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              Mark as Learned
            </Button>
          </div>
        </Card>
      ) : null}

      {showAddForm ? (
        <Card className="p-6">
          <h2 className="text-base font-bold text-[#1E1740]">
            Save an unfamiliar word or phrase
          </h2>
          {error ? (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-2xl bg-[#D94A4A]/10 p-3 text-xs text-[#9B2C2C]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}
          <form onSubmit={handleAddWord} className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="vocab-term" className="block text-xs font-semibold text-[#1E1740]">
                Word or phrase
              </label>
              <input
                id="vocab-term"
                type="text"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="e.g., follow up"
                className="mt-1 w-full rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="vocab-note" className="block text-xs font-semibold text-[#1E1740]">
                Note in your explanation language (optional)
              </label>
              <input
                id="vocab-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional translation or memory cue"
                className="mt-1 w-full rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="vocab-def" className="block text-xs font-semibold text-[#1E1740]">
                Definition
              </label>
              <input
                id="vocab-def"
                type="text"
                value={definition}
                onChange={(e) => setDefinition(e.target.value)}
                placeholder="Clear meaning in simple words"
                className="mt-1 w-full rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="vocab-ex" className="block text-xs font-semibold text-[#1E1740]">
                Example sentence
              </label>
              <input
                id="vocab-ex"
                type="text"
                value={exampleSentence}
                onChange={(e) => setExampleSentence(e.target.value)}
                placeholder="I will follow up with the team tomorrow morning."
                className="mt-1 w-full rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="flex items-center gap-2 sm:col-span-2">
              <Button type="submit" disabled={submitting}>
                {submitting ? "Saving..." : "Save word"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowAddForm(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {filtered.length === 0 ? (
        <Card className="p-8 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-[#6B4CE6]" aria-hidden="true" />
          <p className="mt-3 text-base font-bold text-[#1E1740]">
            No vocabulary items found
          </p>
          <p className="mt-1 text-sm text-[#5C567A]">
            Save unfamiliar words during conversations or add your own phrases above.
          </p>
        </Card>
      ) : (
        <div className="space-y-5">
          {featuredEntry ? (
            <Card className="rounded-[26px] p-6 sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#EFEBF9] text-[#6B4CE6]">
                    <BookOpen className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="rounded-full bg-[#EFEBF9] px-3 py-0.5 text-[11px] font-bold capitalize text-[#432C9E]">
                      {featuredEntry.status}
                    </span>
                    <h2 className="mt-2 text-2xl font-bold text-[#1E1740] sm:text-3xl">
                      {featuredEntry.vocabulary.term}
                    </h2>
                    {featuredEntry.vocabulary.partOfSpeech ? (
                      <p className="mt-0.5 text-xs italic text-[#5C567A]">
                        {featuredEntry.vocabulary.partOfSpeech}
                      </p>
                    ) : null}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(featuredEntry.id)}
                  aria-label={`Remove ${featuredEntry.vocabulary.term}`}
                  className="rounded-full p-2 text-[#5C567A] hover:bg-[#FAF9FF] hover:text-[#D94A4A] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#453E63]">
                {featuredEntry.vocabulary.definition}
              </p>

              <p className="mt-3 rounded-2xl bg-[#FAF9FF] px-4 py-3 text-sm italic text-[#5C567A]">
                “{featuredEntry.vocabulary.exampleSentence}”
              </p>

              {featuredEntry.vocabulary.explanationTranslation ? (
                <p className="mt-2.5 text-xs font-semibold text-[#6B4CE6]">
                  {featuredEntry.vocabulary.explanationTranslation}
                </p>
              ) : null}

              <div className="mt-5">
                {featuredEntry.status !== "learned" ? (
                  <Button
                    type="button"
                    size="lg"
                    className="w-full"
                    onClick={() => updateStatus(featuredEntry.id, "learned")}
                  >
                    Mark as Learned
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    className="w-full"
                    onClick={() => updateStatus(featuredEntry.id, "reviewing")}
                  >
                    Move back to Review
                  </Button>
                )}
              </div>
            </Card>
          ) : null}

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#5C567A]">
              Saved Words ({filtered.length})
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {filtered.map((entry) => {
                const isSelected = featuredEntry?.id === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedId(entry.id)}
                    className={`rounded-full border px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? "border-[#6B4CE6] bg-[#6B4CE6] text-white"
                        : "border-[#E6E0F8] bg-white text-[#1E1740] hover:bg-[#EFEBF9]"
                    }`}
                  >
                    {entry.vocabulary.term}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
