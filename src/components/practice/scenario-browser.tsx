"use client";

import {
  ArrowRight,
  Briefcase,
  ChevronDown,
  Clock,
  GraduationCap,
  Heart,
  Home,
  LayoutGrid,
  MessageSquare,
  Mic,
  Plane,
  Sparkles,
  Star,
  Trophy,
  Users,
  Video,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import {
  DEFAULT_PERSONAS,
  formatLevelLabel,
  PROFICIENCY_LEVELS,
} from "@/lib/constants/catalog";
import type { ConversationMode, ProficiencyLevel, Scenario } from "@/types/domain";

interface ScenarioBrowserProps {
  scenarios: Scenario[];
  defaultLevel: ProficiencyLevel;
  defaultExplanationLang: "am" | "en";
  previewMode?: boolean;
}

const CATEGORIES = [
  { id: "all", label: "All Scenarios", icon: LayoutGrid },
  { id: "everyday", label: "Daily Life", icon: Home },
  { id: "travel", label: "Travel", icon: Plane },
  { id: "career", label: "Work", icon: Briefcase },
  { id: "academic", label: "Education", icon: GraduationCap },
  { id: "social", label: "Social", icon: Users },
] as const;

const SOCIAL_SLUGS = new Set([
  "introducing-yourself",
  "everyday-conversations",
  "talking-with-international-colleagues",
]);

const SCENARIO_IMAGES: Record<string, string> = {
  "ordering-food-restaurant": "/images/scenarios/ordering-food-restaurant.jpg",
  "asking-for-directions": "/images/scenarios/asking-for-directions.jpg",
  "job-interview-practice": "/images/scenarios/job-interview-practice.jpg",
  "introducing-yourself": "/images/scenarios/introducing-yourself.jpg",
  "at-the-doctors": "/images/scenarios/at-the-doctors.jpg",
  "university-discussion": "/images/scenarios/university-discussion.jpg",
  "talking-with-international-colleagues":
    "/images/scenarios/talking-with-international-colleagues.jpg",
  "everyday-conversations": "/images/scenarios/everyday-conversations.jpg",
};

const FAVORITES_STORAGE_KEY = "lingora_favorite_scenarios";

const MODE_OPTIONS: ReadonlyArray<{
  id: ConversationMode;
  label: string;
  description: string;
  icon: typeof MessageSquare;
}> = [
  {
    id: "text",
    label: "Text Chat",
    description: "Type at your own calm pace",
    icon: MessageSquare,
  },
  {
    id: "voice",
    label: "Voice Conversation",
    description: "Speak aloud & hear your avatar",
    icon: Mic,
  },
  {
    id: "video",
    label: "Video Conversation",
    description: "Face-to-face talking avatar + optional cam",
    icon: Video,
  },
];

function LevelBars({ level }: { level: ProficiencyLevel }) {
  const isBeginner = level === "beginner" || level === "elementary";
  const isIntermediate = level === "intermediate";
  const activeCount = isBeginner ? 1 : isIntermediate ? 2 : 3;
  const activeColor = isBeginner
    ? "bg-[#16A34A]"
    : isIntermediate
      ? "bg-[#F59E0B]"
      : "bg-[#653AE4]";

  return (
    <span className="inline-flex items-end gap-0.5" aria-hidden="true">
      <span
        className={`h-2 w-1 rounded-xs ${
          activeCount >= 1 ? activeColor : "bg-[#E2DCF5]"
        }`}
      />
      <span
        className={`h-3 w-1 rounded-xs ${
          activeCount >= 2 ? activeColor : "bg-[#E2DCF5]"
        }`}
      />
      <span
        className={`h-4 w-1 rounded-xs ${
          activeCount >= 3 ? activeColor : "bg-[#E2DCF5]"
        }`}
      />
    </span>
  );
}

function formatDurationRange(estimatedMinutes: number): string {
  const max = Math.max(5, estimatedMinutes);
  const min = Math.max(3, max - 2);
  return `${min}–${max} min`;
}

export function ScenarioBrowser({
  scenarios,
  defaultLevel,
  defaultExplanationLang,
  previewMode = false,
}: ScenarioBrowserProps) {
  const router = useRouter();
  const [category, setCategory] = useState<string>("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [moreOpen, setMoreOpen] = useState(false);
  const [selectedLevel, setSelectedLevel] =
    useState<ProficiencyLevel>(defaultLevel);
  const [explanationLang, setExplanationLang] = useState<"am" | "en">(
    defaultExplanationLang
  );
  const [selectedPersonaSlug, setSelectedPersonaSlug] = useState<string>(
    DEFAULT_PERSONAS[0]!.slug
  );
  const [selectedMode, setSelectedMode] = useState<ConversationMode>("video");
  const [startingSlug, setStartingSlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const moreMenuRef = useRef<HTMLDivElement>(null);
  const scenariosSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setFavorites(parsed.filter((item) => typeof item === "string"));
        }
      }
    } catch {
      // Ignore invalid localStorage data
    }
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        moreMenuRef.current &&
        !moreMenuRef.current.contains(event.target as Node)
      ) {
        setMoreOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function toggleFavorite(slug: string) {
    setFavorites((prev) => {
      const next = prev.includes(slug)
        ? prev.filter((item) => item !== slug)
        : [...prev, slug];
      try {
        window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  }

  function handleResetFilters() {
    setCategory("all");
    setFavoritesOnly(false);
    setMoreOpen(false);
    scenariosSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  const filtered = scenarios.filter((scenario) => {
    if (favoritesOnly && !favorites.includes(scenario.slug)) {
      return false;
    }
    if (category === "all") return true;
    if (category === "social") return SOCIAL_SLUGS.has(scenario.slug);
    return scenario.category === category;
  });

  async function startScenario(scenarioSlug: string) {
    setStartingSlug(scenarioSlug);
    setError(null);

    if (previewMode) {
      const params = new URLSearchParams({
        level: selectedLevel,
        exp: explanationLang,
        persona: selectedPersonaSlug,
        mode: selectedMode,
      });
      router.push(`/practice/preview-${scenarioSlug}?${params.toString()}`);
      return;
    }

    try {
      const response = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenarioSlug,
          difficultyLevel: selectedLevel,
          explanationLanguageCode: explanationLang,
          personaSlug: selectedPersonaSlug,
        }),
      });
      const data = (await response.json()) as {
        conversationId?: string;
        error?: string;
      };
      if (!response.ok || !data.conversationId) {
        setError(data.error ?? "Could not start this conversation.");
        return;
      }
      router.push(`/practice/${data.conversationId}?mode=${selectedMode}`);
    } catch {
      setError("Network error while starting conversation.");
    } finally {
      setStartingSlug(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Step 1: Choose Girl or Boy AI Avatar */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#1E1740]">
              1. Choose your AI speaking partner (Girl or Boy avatar)
            </h2>
            <p className="mt-0.5 text-xs text-[#5C567A]">
              Pick who you feel most comfortable practising real-life English with.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {DEFAULT_PERSONAS.map((persona) => {
            const isSelected = selectedPersonaSlug === persona.slug;
            return (
              <button
                key={persona.slug}
                type="button"
                onClick={() => setSelectedPersonaSlug(persona.slug)}
                className={`flex cursor-pointer flex-col items-center rounded-2xl border p-3 text-center transition-all sm:p-4 ${
                  isSelected
                    ? "border-[#653AE4] bg-[#F4EFFE] shadow-[0_6px_18px_rgba(101,58,228,0.14)]"
                    : "border-[#E6E0F8] bg-[#FAF9FF] hover:bg-white"
                }`}
              >
                <div className="relative h-16 w-16 overflow-hidden rounded-full border-2 border-white shadow-xs">
                  <Image
                    src={persona.avatarUrl}
                    alt={`${persona.name} avatar`}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
                <div className="mt-2.5 flex items-center gap-1.5">
                  <span className="text-sm font-extrabold text-[#1E1740]">
                    {persona.name}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      persona.gender === "girl"
                        ? "bg-[#FCE7F3] text-[#9D174D]"
                        : "bg-[#E0F2FE] text-[#0369A1]"
                    }`}
                  >
                    {persona.gender}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] font-semibold text-[#653AE4]">
                  {persona.roleTitle}
                </p>
                <p className="mt-1 text-[11px] text-[#5C567A]">{persona.tone}</p>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Step 2: Choose Conversation Mode + Level + Explanation Language */}
      <Card tone="sand" className="p-5 sm:p-6">
        <div className="space-y-4">
          <div>
            <h2 className="text-sm font-extrabold text-[#1E1740]">
              2. Choose how you want to talk
            </h2>
            <div className="mt-2.5 grid gap-3 sm:grid-cols-3">
              {MODE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = selectedMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedMode(opt.id)}
                    className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                      active
                        ? "border-[#653AE4] bg-[#653AE4] text-white shadow-sm"
                        : "border-[#DDD4F6] bg-white text-[#1E1740] hover:bg-[#FAF9FF]"
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-[#EFEBF9] text-[#653AE4]"
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-bold sm:text-sm">{opt.label}</p>
                      <p
                        className={`text-[11px] ${
                          active ? "text-[#EAE4FE]" : "text-[#5C567A]"
                        }`}
                      >
                        {opt.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 border-t border-[#E2D9FA] pt-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="session-level"
                className="block text-xs font-bold uppercase tracking-wider text-[#432C9E]"
              >
                Comfort level
              </label>
              <select
                id="session-level"
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value as ProficiencyLevel)}
                className="mt-1.5 w-full rounded-2xl border border-[#DDD4F6] bg-white px-3.5 py-2.5 text-sm text-[#1E1740]"
              >
                {PROFICIENCY_LEVELS.map((lvl) => (
                  <option key={lvl.value} value={lvl.value}>
                    {lvl.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="explanation-lang"
                className="block text-xs font-bold uppercase tracking-wider text-[#432C9E]"
              >
                Explanation language
              </label>
              <select
                id="explanation-lang"
                value={explanationLang}
                onChange={(e) =>
                  setExplanationLang(e.target.value === "am" ? "am" : "en")
                }
                className="mt-1.5 w-full rounded-2xl border border-[#DDD4F6] bg-white px-3.5 py-2.5 text-sm text-[#1E1740]"
              >
                <option value="am">Amharic (አማርኛ)</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>
        </div>
      </Card>

      {/* Step 3: Category Pills & Illustrated Scenario Cards */}
      <div ref={scenariosSectionRef} className="scroll-mt-6 space-y-5">
        <div
          className="flex flex-wrap items-center gap-2.5"
          role="tablist"
          aria-label="Scenario categories"
        >
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = category === cat.id && !favoritesOnly;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setCategory(cat.id);
                  setFavoritesOnly(false);
                }}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
                  active
                    ? "bg-gradient-to-r from-[#5D36DC] to-[#7B52EF] text-white shadow-[0_6px_16px_rgba(101,58,228,0.28)]"
                    : "border border-[#E6E0F8] bg-white text-[#1E1740] shadow-2xs hover:border-[#CFC3F5] hover:bg-[#FAF9FF]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {cat.label}
              </button>
            );
          })}

          <div ref={moreMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen((open) => !open)}
              aria-expanded={moreOpen}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
                favoritesOnly
                  ? "border-[#653AE4] bg-[#EFEBF9] text-[#432C9E]"
                  : "border-[#E6E0F8] bg-white text-[#1E1740] shadow-2xs hover:border-[#CFC3F5] hover:bg-[#FAF9FF]"
              }`}
            >
              <span>{favoritesOnly ? "Saved" : "More"}</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${
                  moreOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {moreOpen ? (
              <div className="absolute left-0 z-20 mt-2 w-48 rounded-2xl border border-[#E6E0F8] bg-white p-1.5 shadow-[0_12px_32px_rgba(30,23,64,0.12)] sm:left-auto sm:right-0">
                <button
                  type="button"
                  onClick={() => {
                    setFavoritesOnly(true);
                    setMoreOpen(false);
                  }}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#1E1740] hover:bg-[#F4F0FE]"
                >
                  <Heart
                    className="h-3.5 w-3.5 text-[#653AE4]"
                    aria-hidden="true"
                  />
                  Saved scenarios ({favorites.length})
                </button>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#1E1740] hover:bg-[#F4F0FE]"
                >
                  <LayoutGrid
                    className="h-3.5 w-3.5 text-[#5C567A]"
                    aria-hidden="true"
                  />
                  Show all scenarios
                </button>
              </div>
            ) : null}
          </div>
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-2xl bg-[#D94A4A]/10 px-4 py-3 text-sm text-[#9B2C2C]"
          >
            {error}
          </p>
        ) : null}

        {filtered.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-sm font-bold text-[#1E1740]">
              No matching scenarios found
            </p>
            <p className="mt-1 text-xs text-[#5C567A]">
              {favoritesOnly
                ? "Tap the heart icon on any card to save it here."
                : "Try switching back to All Scenarios."}
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#EFEBF9] px-4 py-2 text-xs font-bold text-[#432C9E] hover:bg-[#E5DDF7]"
            >
              Show All Scenarios
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
            {filtered.map((scenario) => {
              const isFavorite = favorites.includes(scenario.slug);
              const imageSrc = brokenImages[scenario.slug]
                ? "/images/lingora-landmarks.jpg"
                : (SCENARIO_IMAGES[scenario.slug] ?? "/images/lingora-landmarks.jpg");
              const isStarting = startingSlug === scenario.slug;

              return (
                <article
                  key={scenario.slug}
                  className="group flex flex-col rounded-[24px] border border-[#EAE4FA] bg-white p-3.5 shadow-[0_8px_24px_rgba(107,76,230,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D7CCF5] hover:shadow-[0_14px_32px_rgba(101,58,228,0.12)]"
                >
                  {/* Illustration Banner + Favorite Toggle */}
                  <div className="relative h-40 w-full overflow-hidden rounded-[18px] bg-[#F3EEFC]">
                    <Image
                      src={imageSrc}
                      alt={scenario.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      onError={() =>
                        setBrokenImages((prev) => ({
                          ...prev,
                          [scenario.slug]: true,
                        }))
                      }
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <button
                      type="button"
                      onClick={() => toggleFavorite(scenario.slug)}
                      aria-label={
                        isFavorite
                          ? `Remove ${scenario.title} from saved scenarios`
                          : `Save ${scenario.title} to favorites`
                      }
                      aria-pressed={isFavorite}
                      className="absolute right-2.5 top-2.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/95 text-[#2D225A] shadow-[0_4px_12px_rgba(30,23,64,0.14)] transition-transform hover:scale-105"
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          isFavorite
                            ? "fill-[#653AE4] text-[#653AE4]"
                            : "text-[#2D225A]"
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  {/* Card Details */}
                  <div className="flex flex-1 flex-col px-1.5 pb-1 pt-4">
                    <h3 className="text-lg font-extrabold leading-snug tracking-tight text-[#1E1740]">
                      {scenario.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#5C567A]">
                      {scenario.description}
                    </p>

                    <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-xs font-bold text-[#1E1740]">
                      <span className="inline-flex items-center gap-2">
                        <LevelBars level={scenario.recommendedLevel} />
                        <span>{formatLevelLabel(scenario.recommendedLevel)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#3B335E]">
                        <Clock className="h-3.5 w-3.5 text-[#1E1740]" aria-hidden="true" />
                        {formatDurationRange(scenario.estimatedMinutes)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => startScenario(scenario.slug)}
                      disabled={startingSlug !== null}
                      className="mt-3.5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#5D36DC] to-[#7B52EF] px-5 py-2.5 text-sm font-bold text-white shadow-[0_6px_16px_rgba(101,58,228,0.26)] transition-all hover:from-[#532ED0] hover:to-[#6F46E5] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <span>{isStarting ? "Starting..." : "Start Practice"}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Bottom Motivation Banner */}
        <div className="relative overflow-hidden rounded-[24px] border border-[#DFD4F8] bg-gradient-to-r from-[#E3D8FD] via-[#ECE5FE] to-[#D9CCFC] px-6 py-5 shadow-[0_8px_24px_rgba(107,76,230,0.08)] sm:px-8">
          <div
            className="pointer-events-none absolute -bottom-10 left-1/3 h-28 w-56 rounded-full bg-white/35 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative z-10 flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/60 shadow-[0_6px_18px_rgba(101,58,228,0.12)]">
                <Trophy
                  className="h-8 w-8 fill-[#FFC024] text-[#D97706]"
                  aria-hidden="true"
                />
                <Sparkles
                  className="absolute -right-1.5 -top-1.5 h-4 w-4 fill-[#7B52EF] text-[#7B52EF]"
                  aria-hidden="true"
                />
              </div>

              <div>
                <h3 className="flex flex-wrap items-center justify-center gap-2 text-lg font-extrabold tracking-tight text-[#1E1740] sm:justify-start sm:text-xl">
                  <span>Speak. Practice. Improve.</span>
                  <Star
                    className="h-5 w-5 fill-[#FFC024] text-[#F59E0B]"
                    aria-hidden="true"
                  />
                </h3>
                <p className="mt-0.5 text-sm font-medium text-[#3F3569]">
                  Real conversations. Real confidence.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border border-[#D4C7F7] bg-white px-6 py-2.5 text-sm font-bold text-[#1E1740] shadow-[0_4px_14px_rgba(101,58,228,0.10)] transition-all hover:-translate-y-0.5 hover:bg-[#FAF8FF]"
            >
              <span>View All Scenarios</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
