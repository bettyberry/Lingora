"use client";

import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Bell,
  BookmarkPlus,
  BookOpen,
  Check,
  Clock,
  Flame,
  Home,
  LayoutGrid,
  Palette,
  PawPrint,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Target,
  Trash2,
  Trophy,
  Volume2,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  VOCABULARY_CATEGORY_LESSONS,
  type LessonWordItem,
  type VocabularyCategoryLesson,
} from "@/lib/constants/vocabulary-lessons";
import { saveVocabularySchema } from "@/lib/validation/schemas";
import type { UserVocabularyEntry, VocabularyStatus } from "@/types/domain";

interface VocabularyManagerProps {
  initialEntries: UserVocabularyEntry[];
  explanationLanguageCode: string;
  displayName?: string;
  streakDays?: number;
  xpPoints?: number;
  previewMode?: boolean;
}

const FALLBACK_DISTRACTORS = [
  "To pause briefly before answering in a meeting",
  "A polite way to ask for directions on foot",
  "Sharing a quick update with your team",
];

function CategoryIcon({ id }: { id: VocabularyCategoryLesson["id"] }) {
  if (id === "food") {
    return (
      <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
        <path d="M18 8C19 5 22 4 24 5C23 8 20 9 18 8Z" fill="#22C55E" />
        <path d="M18 7V11" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M18 11C13 10 8 13 8 19C8 26 13 31 16.5 31C17.5 31 18 30.2 18 30.2C18 30.2 18.5 31 19.5 31C23 31 28 26 28 19C28 13 23 10 18 11Z"
          fill="#EF4444"
        />
        <ellipse cx="13.5" cy="16.5" rx="2" ry="3.5" transform="rotate(-15 13.5 16.5)" fill="#FCA5A5" fillOpacity="0.65" />
      </svg>
    );
  }
  if (id === "travel") {
    return (
      <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
        <path
          d="M29 7L19 14L9 11L6 14L14 19L10 24L7 23L5 25L10 27L12 32L14 30L13 27L18 23L23 31L26 28L23 18L30 8.5C30.6 7.7 29.8 6.5 29 7Z"
          fill="#38BDF8"
        />
      </svg>
    );
  }
  if (id === "animals") {
    return <PawPrint className="h-7 w-7 fill-[#7C4DFF] text-[#7C4DFF]" aria-hidden="true" />;
  }
  if (id === "hobbies") {
    return <Palette className="h-7 w-7 text-[#D97706]" aria-hidden="true" />;
  }
  return <Home className="h-7 w-7 fill-[#4F46E5] text-[#4F46E5]" aria-hidden="true" />;
}

export function VocabularyManager({
  initialEntries,
  explanationLanguageCode,
  displayName = "Alex",
  streakDays = 0,
  xpPoints = 0,
  previewMode = false,
}: VocabularyManagerProps) {
  const [entries, setEntries] = useState<UserVocabularyEntry[]>(initialEntries);
  const [filter, setFilter] = useState<"all" | VocabularyStatus>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialEntries[0]?.id ?? null
  );
  const [activeNavTab, setActiveNavTab] = useState<
    "learn" | "review" | "categories" | "my-vocab"
  >("learn");
  const [selectedCategoryId, setSelectedCategoryId] =
    useState<VocabularyCategoryLesson["id"]>("food");
  const [studyMode, setStudyMode] = useState<
    "none" | "lesson" | "flashcards" | "quiz"
  >("none");
  const [lessonIndex, setLessonIndex] = useState(0);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [showDefinition, setShowDefinition] = useState(false);
  const [newThisWeekCount, setNewThisWeekCount] = useState<number>(
    initialEntries.length
  );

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
  const [savingLessonTerm, setSavingLessonTerm] = useState<string | null>(null);

  const categoriesRef = useRef<HTMLDivElement | null>(null);
  const myVocabRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    setNewThisWeekCount(
      entries.filter((entry) => new Date(entry.createdAt).getTime() >= weekAgo).length
    );
  }, [entries]);

  const activeCategory =
    VOCABULARY_CATEGORY_LESSONS.find((c) => c.id === selectedCategoryId) ??
    VOCABULARY_CATEGORY_LESSONS[0]!;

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

  const learnedCount = entries.filter((e) => e.status === "learned").length;
  const retentionRate =
    entries.length > 0 ? Math.round((learnedCount / entries.length) * 100) : 0;

  // Overall learning progress ring & top 3 category progress bars
  const totalLessonWords = VOCABULARY_CATEGORY_LESSONS.reduce(
    (sum, cat) => sum + cat.words.length,
    0
  );
  const savedTermsSet = useMemo(
    () => new Set(entries.map((e) => e.vocabulary.term.toLowerCase())),
    [entries]
  );

  const categoryProgressRows = useMemo(() => {
    return VOCABULARY_CATEGORY_LESSONS.slice(0, 3).map((cat) => {
      const matched = cat.words.filter((w) =>
        savedTermsSet.has(w.term.toLowerCase())
      ).length;
      const pct = Math.round((matched / Math.max(1, cat.words.length)) * 100);
      return {
        id: cat.id,
        label: cat.label,
        pct,
      };
    });
  }, [savedTermsSet]);

  const overallLessonPct = useMemo(() => {
    const matchedLessonWords = VOCABULARY_CATEGORY_LESSONS.reduce(
      (sum, cat) =>
        sum +
        cat.words.filter((w) => savedTermsSet.has(w.term.toLowerCase())).length,
      0
    );
    const combinedPct = Math.round(
      ((matchedLessonWords + learnedCount) /
        Math.max(1, totalLessonWords + Math.max(1, entries.length))) *
        100
    );
    return Math.min(100, Math.max(retentionRate > 0 ? retentionRate : 0, combinedPct));
  }, [entries.length, learnedCount, retentionRate, savedTermsSet, totalLessonWords]);

  const quizOptions = useMemo(() => {
    if (!activeReviewCard) return [];
    const correct = activeReviewCard.vocabulary.definition;
    const otherDefs = entries
      .filter((e) => e.id !== activeReviewCard.id)
      .map((e) => e.vocabulary.definition);

    const pool = [...new Set([...otherDefs, ...FALLBACK_DISTRACTORS])]
      .filter((def) => def !== correct)
      .slice(0, 2);

    const combined = [correct, ...pool];
    const shift = activeReviewCard.vocabulary.term.length % combined.length;
    return [...combined.slice(shift), ...combined.slice(0, shift)];
  }, [activeReviewCard, entries]);

  function speakWord(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.92;
    window.speechSynthesis.speak(utterance);
  }

  async function saveWordEntry(payload: {
    term: string;
    partOfSpeech?: string;
    definition: string;
    exampleSentence: string;
    amharicNote?: string | null;
  }) {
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
          term: payload.term.trim(),
          partOfSpeech: payload.partOfSpeech ?? null,
          definition: payload.definition.trim(),
          exampleSentence: payload.exampleSentence.trim(),
          explanationLanguageCode,
          explanationTranslation: payload.amharicNote ?? null,
          createdAt: now,
        },
      };
      setEntries((prev) => [newEntry, ...prev]);
      setSelectedId(newEntry.id);
      return true;
    }

    const response = await fetch("/api/vocabulary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        term: payload.term.trim(),
        partOfSpeech: payload.partOfSpeech ?? null,
        definition: payload.definition.trim(),
        exampleSentence: payload.exampleSentence.trim(),
        explanationLanguageCode,
        explanationTranslation: payload.amharicNote ?? null,
        languageCode: "en",
      }),
    });

    const data = (await response.json()) as { id?: string; error?: string };
    if (!response.ok) {
      setError(data.error ?? "Unable to save this phrase.");
      return false;
    }

    const refreshed = await fetch("/api/vocabulary");
    if (refreshed.ok) {
      const listData = (await refreshed.json()) as {
        entries: UserVocabularyEntry[];
      };
      setEntries(listData.entries);
      if (data.id) setSelectedId(data.id);
    }
    return true;
  }

  async function handleAddWord(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = saveVocabularySchema.safeParse({
      term,
      definition,
      exampleSentence,
      explanationLanguageCode,
      explanationTranslation: note.trim() || null,
      languageCode: "en",
    });

    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ??
          "Please fill in the word, meaning, and an example sentence."
      );
      return;
    }

    setSubmitting(true);
    try {
      const ok = await saveWordEntry({
        term: parsed.data.term,
        definition: parsed.data.definition,
        exampleSentence: parsed.data.exampleSentence,
        amharicNote: parsed.data.explanationTranslation ?? null,
      });
      if (ok) {
        setTerm("");
        setDefinition("");
        setExampleSentence("");
        setNote("");
        setShowAddForm(false);
      }
    } catch {
      setError("Network error saving vocabulary.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveLessonWord(word: LessonWordItem) {
    if (savedTermsSet.has(word.term.toLowerCase())) return;
    setSavingLessonTerm(word.term);
    try {
      await saveWordEntry({
        term: word.term,
        partOfSpeech: word.partOfSpeech,
        definition: word.definition,
        exampleSentence: word.exampleSentence,
        amharicNote: word.amharicNote,
      });
    } finally {
      setSavingLessonTerm(null);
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

  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (overallLessonPct / 100) * ringCircumference;
  const initials = displayName[0]?.toUpperCase() ?? "A";
  const currentLessonWord =
    activeCategory.words[lessonIndex] ?? activeCategory.words[0]!;

  return (
    <div className="space-y-6">
      {/* Top Search & Gamified Stats Header Bar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#653AE4]"
            aria-hidden="true"
          />
          <label htmlFor="vocab-search" className="sr-only">
            Search words, topics
          </label>
          <input
            id="vocab-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search words, topics..."
            className="w-full rounded-full border border-[#E5DDF8] bg-white py-2.5 pl-10 pr-4 text-sm text-[#1E1740] shadow-2xs placeholder:text-[#8E87AB] focus:border-[#653AE4] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F8DFC6] bg-white px-3.5 py-1.5 text-xs font-bold text-[#1E1740] shadow-2xs">
            <Flame className="h-4 w-4 fill-[#FF7A1A] text-[#FF7A1A]" aria-hidden="true" />
            <span>{streakDays} Day Streak</span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FBE8B8] bg-white px-3.5 py-1.5 text-xs font-bold text-[#1E1740] shadow-2xs">
            <Star className="h-4 w-4 fill-[#FFC024] text-[#FFC024]" aria-hidden="true" />
            <span>{xpPoints} XP</span>
          </div>

          <Link
            href="/history"
            aria-label="View progress updates"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E6E0F8] bg-white text-[#5C567A] shadow-2xs hover:text-[#653AE4]"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
          </Link>

          <Link
            href="/settings"
            aria-label="Open profile and settings"
            className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#653AE4] to-[#8C6FF7] text-sm font-bold text-white shadow-xs"
          >
            {initials}
            <span
              className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>

      {/* Hero Vocabulary Header Banner + Owl Mascot + Your Vocabulary Stats */}
      <div className="relative overflow-hidden rounded-[28px] border border-white/85 bg-gradient-to-br from-[#F4EEFF] via-[#EDE3FE] to-[#E5D8FC] p-5 shadow-[0_14px_38px_rgba(107,76,230,0.1)] sm:p-7">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          {/* Left Title + Aa Icon */}
          <div className="flex items-start gap-4 lg:col-span-5">
            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#885DF6] to-[#6336DE] text-lg font-extrabold text-white shadow-[0_8px_20px_rgba(99,54,222,0.3)]">
              Aa
              <span
                className="absolute -right-2 -top-2 h-3 w-3 rounded-full bg-[#FFC533]"
                aria-hidden="true"
              />
            </div>

            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-[#1E1740] sm:text-4xl">
                Vocabulary
              </h1>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#4E476E] sm:text-sm">
                Learn new words, review them, and use them in real conversations.
              </p>
            </div>
          </div>

          {/* Center Mascot + Floating Greeting Bubbles */}
          <div className="relative hidden items-center justify-center lg:col-span-3 lg:flex">
            <div className="relative h-36 w-44">
              <Image
                src="/images/lingora-owl-hero.png"
                alt="Lingora owl reading vocabulary"
                fill
                sizes="176px"
                className="object-contain drop-shadow-[0_10px_20px_rgba(95,60,210,0.18)]"
              />
              <span className="absolute -left-5 top-1 -rotate-6 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#653AE4] shadow-xs">
                Bonjour!
              </span>
              <span className="absolute -left-8 top-9 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#1E1740] shadow-xs">
                Hello!
              </span>
              <span className="absolute -left-4 bottom-4 rotate-3 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#653AE4] shadow-xs">
                Hola!
              </span>
            </div>
          </div>

          {/* Right Card: Your Vocabulary Stats */}
          <div className="lg:col-span-4">
            <div className="rounded-[22px] border border-white bg-white/95 p-4 shadow-[0_10px_28px_rgba(107,76,230,0.1)]">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#1E1740]">
                <BarChart3 className="h-4 w-4 text-[#653AE4]" aria-hidden="true" />
                <span>Your Vocabulary Stats</span>
              </div>

              <div className="mt-3 grid grid-cols-3 divide-x divide-[#EFEBF9] text-center">
                <div className="px-1">
                  <BookOpen
                    className="mx-auto h-4 w-4 text-[#653AE4]"
                    aria-hidden="true"
                  />
                  <p className="mt-1.5 text-lg font-extrabold text-[#1E1740]">
                    {entries.length}
                  </p>
                  <p className="text-[10px] font-medium text-[#5C567A]">
                    Total Words
                  </p>
                </div>

                <div className="px-1">
                  <Target
                    className="mx-auto h-4 w-4 text-[#EF4444]"
                    aria-hidden="true"
                  />
                  <p className="mt-1.5 text-lg font-extrabold text-[#1E1740]">
                    {retentionRate}%
                  </p>
                  <p className="text-[10px] font-medium text-[#5C567A]">
                    Retention Rate
                  </p>
                </div>

                <div className="px-1">
                  <Star
                    className="mx-auto h-4 w-4 fill-[#FFC024] text-[#FFC024]"
                    aria-hidden="true"
                  />
                  <p className="mt-1.5 text-lg font-extrabold text-[#1E1740]">
                    {newThisWeekCount}
                  </p>
                  <p className="text-[10px] font-medium text-[#5C567A]">
                    New This Week
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Pill Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => {
            setActiveNavTab("learn");
            setLessonIndex(0);
            setStudyMode("lesson");
          }}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
            activeNavTab === "learn"
              ? "bg-gradient-to-r from-[#653AE4] to-[#7B52EF] text-white shadow-[0_6px_16px_rgba(101,58,228,0.26)]"
              : "border border-[#E5DDF8] bg-white text-[#1E1740] hover:bg-[#FAF9FF]"
          }`}
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          Learn New Words
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveNavTab("review");
            setReviewIndex(0);
            setShowDefinition(false);
            setStudyMode((prev) => (prev === "flashcards" ? "none" : "flashcards"));
          }}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
            activeNavTab === "review"
              ? "bg-gradient-to-r from-[#653AE4] to-[#7B52EF] text-white shadow-[0_6px_16px_rgba(101,58,228,0.26)]"
              : "border border-[#E5DDF8] bg-white text-[#1E1740] hover:bg-[#FAF9FF]"
          }`}
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Review Words
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveNavTab("categories");
            categoriesRef.current?.scrollIntoView({ behavior: "smooth" });
          }}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
            activeNavTab === "categories"
              ? "bg-gradient-to-r from-[#653AE4] to-[#7B52EF] text-white shadow-[0_6px_16px_rgba(101,58,228,0.26)]"
              : "border border-[#E5DDF8] bg-white text-[#1E1740] hover:bg-[#FAF9FF]"
          }`}
        >
          <LayoutGrid className="h-4 w-4" aria-hidden="true" />
          Word Categories
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveNavTab("my-vocab");
            myVocabRef.current?.scrollIntoView({ behavior: "smooth" });
          }}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
            activeNavTab === "my-vocab"
              ? "bg-gradient-to-r from-[#653AE4] to-[#7B52EF] text-white shadow-[0_6px_16px_rgba(101,58,228,0.26)]"
              : "border border-[#E5DDF8] bg-white text-[#1E1740] hover:bg-[#FAF9FF]"
          }`}
        >
          <Star className="h-4 w-4" aria-hidden="true" />
          My Vocabulary
        </button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="sm:ml-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add word
        </Button>
      </div>

      {/* Middle Row: Today's Lesson + Popular Categories */}
      <div ref={categoriesRef} className="grid gap-5 lg:grid-cols-12">
        {/* Today's Lesson */}
        <Card className="p-5 sm:p-6 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#1E1740]">
              Today&apos;s Lesson
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F4EFFE] px-3 py-1 text-xs font-semibold text-[#5E35DA]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {activeCategory.durationLabel}
            </span>
          </div>

          <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
            {/* Stacked Apple Flashcard Graphic */}
            <div className="relative flex h-32 w-36 shrink-0 items-center justify-center rounded-2xl bg-[#F6F2FF]">
              <div className="absolute h-24 w-24 translate-x-2 rotate-6 rounded-2xl border border-[#E6DDF9] bg-[#FDF5E6] shadow-xs" />
              <div className="absolute h-24 w-24 -translate-x-2 -rotate-6 rounded-2xl border border-[#E6DDF9] bg-[#EBE4FE] shadow-xs" />
              <div className="relative flex h-24 w-24 flex-col items-center justify-center rounded-2xl border border-white bg-white p-2 shadow-sm">
                <CategoryIcon id={activeCategory.id} />
                <span className="mt-1 text-xs font-extrabold text-[#1E1740]">
                  {activeCategory.id === "food" ? "apple" : activeCategory.label.split(" ")[0]}
                </span>
              </div>
            </div>

            <div className="flex-1 text-center sm:text-left">
              <h3 className="text-xl font-extrabold text-[#1E1740]">
                {activeCategory.lessonTitle}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#5C567A] sm:text-sm">
                Learn {activeCategory.words.length} useful words related to{" "}
                {activeCategory.label.toLowerCase()}.
              </p>

              <button
                type="button"
                onClick={() => {
                  setLessonIndex(0);
                  setStudyMode("lesson");
                }}
                className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#653AE4] to-[#7B52EF] px-5 py-2.5 text-xs font-bold text-white shadow-[0_8px_20px_rgba(101,58,228,0.28)] transition-transform hover:scale-[1.02] sm:text-sm"
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Start Learning
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </Card>

        {/* Popular Categories */}
        <Card className="p-5 sm:p-6 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#1E1740]">
              <Star className="h-4 w-4 fill-[#7C4DFF] text-[#7C4DFF]" aria-hidden="true" />
              Popular Categories
            </h2>
            <button
              type="button"
              onClick={() => {
                setActiveNavTab("my-vocab");
                myVocabRef.current?.scrollIntoView({ behavior: "smooth" });
              }}
              className="cursor-pointer text-xs font-semibold text-[#5E35DA] hover:underline"
            >
              View All →
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {VOCABULARY_CATEGORY_LESSONS.map((cat) => {
              const isSelected = selectedCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategoryId(cat.id);
                    setLessonIndex(0);
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border px-2 py-3 text-center transition-all ${
                    cat.bgTint
                  } ${
                    isSelected
                      ? "border-[#653AE4] ring-2 ring-[#653AE4]/20"
                      : "border-white hover:-translate-y-0.5"
                  }`}
                >
                  <CategoryIcon id={cat.id} />
                  <span className="mt-2 text-[11px] font-bold leading-tight text-[#1E1740]">
                    {cat.label}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#D8CEFA] bg-[#F7F4FF] px-2 py-3 text-center transition-colors hover:bg-[#EFEBF9]"
            >
              <Plus className="h-6 w-6 text-[#653AE4]" aria-hidden="true" />
              <span className="mt-2 text-[11px] font-bold text-[#1E1740]">More</span>
            </button>
          </div>
        </Card>
      </div>

      {/* Bottom Row: Your Learning Progress + Build Your Vocabulary, Faster! */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Your Learning Progress */}
        <Card className="p-5 sm:p-6 lg:col-span-5">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#1E1740]">
            <BarChart3 className="h-4 w-4 text-[#653AE4]" aria-hidden="true" />
            Your Learning Progress
          </h2>

          <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
              <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90">
                <defs>
                  <linearGradient id="vocabProgressGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#14B8A6" />
                    <stop offset="100%" stopColor="#653AE4" />
                  </linearGradient>
                </defs>
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  fill="none"
                  stroke="#EFEBF9"
                  strokeWidth="10"
                />
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  fill="none"
                  stroke="url(#vocabProgressGrad)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className="absolute text-center">
                <p className="text-2xl font-extrabold text-[#1E1740]">
                  {overallLessonPct}%
                </p>
                <p className="text-[10px] font-medium text-[#5C567A]">
                  Overall Progress
                </p>
              </div>
            </div>

            <div className="w-full space-y-3">
              {categoryProgressRows.map((row) => (
                <div key={row.id}>
                  <div className="flex items-center justify-between text-xs font-semibold text-[#1E1740]">
                    <span>{row.label}</span>
                    <span className="text-[#5C567A]">{row.pct}%</span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#EFEBF9]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#653AE4] to-[#9878F8] transition-all duration-300"
                      style={{ width: `${Math.max(8, row.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Build Your Vocabulary, Faster! Purple Challenge Banner */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-[24px] bg-gradient-to-r from-[#5C35D5] via-[#6B45E6] to-[#8C6DF7] p-6 text-white shadow-[0_14px_34px_rgba(107,76,230,0.28)] sm:flex-row sm:items-center lg:col-span-7">
          <div className="relative z-10 max-w-sm">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-[#FFC533]">
                <Trophy className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="text-xl font-extrabold text-white">
                Build Your Vocabulary, Faster!
              </h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#EAE4FE] sm:text-sm">
              Complete daily challenges and test your recall on saved phrases.
            </p>

            <button
              type="button"
              disabled={entries.length === 0}
              onClick={() => {
                setReviewIndex(0);
                setSelectedChoice(null);
                setQuizChecked(false);
                setStudyMode((prev) => (prev === "quiz" ? "none" : "quiz"));
              }}
              className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#FFC533] px-5 py-2.5 text-xs font-extrabold text-[#1E1740] shadow-sm transition-colors hover:bg-[#FFD057] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
            >
              {studyMode === "quiz" ? "Close Challenge" : "Start Challenge"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="relative mt-4 h-28 w-28 shrink-0 self-center sm:mt-0 sm:h-40 sm:w-40 sm:self-end">
            <Image
              src="/images/lingora-owl-hero.png"
              alt=""
              fill
              sizes="160px"
              className="object-contain drop-shadow-[0_10px_24px_rgba(30,23,64,0.28)]"
            />
          </div>
        </div>
      </div>

      {/* Interactive Lesson Mode (from Today's Lesson / Learn New Words) */}
      {studyMode === "lesson" && currentLessonWord ? (
        <Card tone="sand" className="p-6 sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#653AE4]">
                Lesson · {activeCategory.label}
              </span>
              <h3 className="text-lg font-extrabold text-[#1E1740]">
                {activeCategory.lessonTitle} ({lessonIndex + 1}/
                {activeCategory.words.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setStudyMode("none")}
              aria-label="Close lesson"
              className="cursor-pointer rounded-full p-1.5 text-[#5C567A] hover:bg-white hover:text-[#1E1740]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 rounded-[22px] border border-[#E6E0F8] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-semibold italic text-[#653AE4]">
                  {currentLessonWord.partOfSpeech}
                </span>
                <h4 className="text-2xl font-extrabold text-[#1E1740]">
                  {currentLessonWord.term}
                </h4>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => speakWord(currentLessonWord.term)}
                  aria-label={`Pronounce ${currentLessonWord.term}`}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#F4EFFE] px-3.5 py-2 text-xs font-semibold text-[#653AE4] hover:bg-[#E7DDFC]"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  Listen
                </button>

                <Button
                  type="button"
                  size="sm"
                  variant={
                    savedTermsSet.has(currentLessonWord.term.toLowerCase())
                      ? "secondary"
                      : "primary"
                  }
                  disabled={
                    savedTermsSet.has(currentLessonWord.term.toLowerCase()) ||
                    savingLessonTerm === currentLessonWord.term
                  }
                  onClick={() => handleSaveLessonWord(currentLessonWord)}
                >
                  {savedTermsSet.has(currentLessonWord.term.toLowerCase()) ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Saved
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      Save word
                    </>
                  )}
                </Button>
              </div>
            </div>

            <p className="mt-3 text-sm text-[#453E63]">
              {currentLessonWord.definition}
            </p>
            <p className="mt-2.5 rounded-2xl bg-[#FAF9FF] px-4 py-2.5 text-sm italic text-[#5C567A]">
              “{currentLessonWord.exampleSentence}”
            </p>
            <p className="mt-2 text-xs font-semibold text-[#653AE4]">
              {currentLessonWord.amharicNote}
            </p>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setLessonIndex(
                  (i) =>
                    (i - 1 + activeCategory.words.length) %
                    activeCategory.words.length
                )
              }
            >
              Previous
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() =>
                setLessonIndex((i) => (i + 1) % activeCategory.words.length)
              }
            >
              Next word
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </Card>
      ) : null}

      {/* Owl-Guided Practice Quiz */}
      {studyMode === "quiz" && activeReviewCard ? (
        <Card className="mx-auto max-w-md rounded-[28px] p-6">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStudyMode("none")}
              aria-label="Close quiz"
              className="cursor-pointer text-[#5C567A] hover:text-[#1E1740]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#EFEBF9]">
              <div
                className="h-full rounded-full bg-[#6B4CE6] transition-all duration-300"
                style={{
                  width: `${Math.round(
                    ((reviewIndex + 1) /
                      Math.max(1, reviewQueue.length || entries.length)) *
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
              <p className="font-bold text-[#6B4CE6]">Vocabulary Challenge</p>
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
                  optionClass = "border-[#6B4CE6] bg-[#6B4CE6] text-white";
                } else if (isPicked) {
                  optionClass = "border-[#FFB020] bg-[#FFF4D6] text-[#1E1740]";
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
                  className={`w-full cursor-pointer rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-colors ${optionClass}`}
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
              {reviewIndex + 1} / {Math.max(1, reviewQueue.length)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowDefinition((prev) => !prev)}
            className="mt-5 w-full cursor-pointer rounded-[24px] border border-[#E6E0F8] bg-white p-8 text-center transition-colors hover:bg-[#FAF9FF]"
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

      {/* Add Word Form */}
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

      {/* My Vocabulary Notebook */}
      <div ref={myVocabRef} className="space-y-4 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-[#1E1740]">
            My Vocabulary Notebook
          </h2>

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
                  label: `Learned (${learnedCount})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  filter === tab.id
                    ? "bg-[#6B4CE6] text-white"
                    : "border border-[#E6E0F8] bg-white text-[#453E63] hover:bg-[#EFEBF9]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <Card className="p-8 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-[#6B4CE6]" aria-hidden="true" />
            <p className="mt-3 text-base font-bold text-[#1E1740]">
              No vocabulary items found
            </p>
            <p className="mt-1 text-sm text-[#5C567A]">
              Save words from Today&apos;s Lesson, during conversations, or add your own
              phrases above.
            </p>
          </Card>
        ) : (
          <div className="space-y-4">
            {featuredEntry ? (
              <Card className="rounded-[26px] p-6 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#EFEBF9] text-[#6B4CE6]">
                      <BookOpen className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <div>
                      <span className="rounded-full bg-[#EFEBF9] px-3 py-0.5 text-[11px] font-bold capitalize text-[#432C9E]">
                        {featuredEntry.status}
                      </span>
                      <h3 className="mt-2 text-2xl font-bold text-[#1E1740]">
                        {featuredEntry.vocabulary.term}
                      </h3>
                      {featuredEntry.vocabulary.partOfSpeech ? (
                        <p className="mt-0.5 text-xs italic text-[#5C567A]">
                          {featuredEntry.vocabulary.partOfSpeech}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => speakWord(featuredEntry.vocabulary.term)}
                      aria-label={`Pronounce ${featuredEntry.vocabulary.term}`}
                      className="cursor-pointer rounded-full p-2 text-[#653AE4] hover:bg-[#F4EFFE]"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(featuredEntry.id)}
                      aria-label={`Remove ${featuredEntry.vocabulary.term}`}
                      className="cursor-pointer rounded-full p-2 text-[#5C567A] hover:bg-[#FAF9FF] hover:text-[#D94A4A]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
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
                      className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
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
    </div>
  );
}
