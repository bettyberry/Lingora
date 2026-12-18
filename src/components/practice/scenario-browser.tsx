"use client";

import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MessageSquare,
  Mic,
  Video,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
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
  { id: "all", label: "All scenarios" },
  { id: "everyday", label: "Everyday" },
  { id: "career", label: "Career & Interviews" },
  { id: "academic", label: "University & Scholarships" },
  { id: "travel", label: "Travel" },
] as const;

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

export function ScenarioBrowser({
  scenarios,
  defaultLevel,
  defaultExplanationLang,
  previewMode = false,
}: ScenarioBrowserProps) {
  const router = useRouter();
  const [category, setCategory] = useState<string>("all");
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

  const filtered =
    category === "all"
      ? scenarios
      : scenarios.filter((s) => s.category === category);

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

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {DEFAULT_PERSONAS.map((persona) => {
            const isSelected = selectedPersonaSlug === persona.slug;
            return (
              <button
                key={persona.slug}
                type="button"
                onClick={() => setSelectedPersonaSlug(persona.slug)}
                className={`flex cursor-pointer flex-col items-center rounded-2xl border p-4 text-center transition-all ${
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

      {/* Step 3: Choose Real-World Scenario */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Scenario categories">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={category === cat.id}
            onClick={() => setCategory(cat.id)}
            className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              category === cat.id
                ? "bg-[#6B4CE6] text-white"
                : "border border-[#E6E0F8] bg-white text-[#453E63] hover:bg-[#EFEBF9]"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {error ? (
        <p role="alert" className="rounded-2xl bg-[#D94A4A]/10 px-4 py-3 text-sm text-[#9B2C2C]">
          {error}
        </p>
      ) : null}

      <div className="grid gap-5 md:grid-cols-2">
        {filtered.map((scenario) => (
          <Card key={scenario.slug} className="flex flex-col justify-between p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#EFEBF9] px-3 py-0.5 text-xs font-semibold text-[#432C9E]">
                  {formatLevelLabel(scenario.recommendedLevel)}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-[#5C567A]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  ~{scenario.estimatedMinutes} min
                </span>
              </div>

              <h2 className="mt-3 text-lg font-bold text-[#1E1740]">
                {scenario.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#5C567A]">
                {scenario.description}
              </p>

              {scenario.learningObjectives?.length ? (
                <ul className="mt-3.5 space-y-1.5 rounded-2xl bg-[#FAF9FF] p-3 text-xs text-[#453E63]">
                  {scenario.learningObjectives.slice(0, 2).map((obj) => (
                    <li key={obj} className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B4CE6]"
                        aria-hidden="true"
                      />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div className="mt-5 border-t border-[#EFEBF9] pt-4">
              <Button
                type="button"
                onClick={() => startScenario(scenario.slug)}
                disabled={startingSlug !== null}
                className="w-full"
              >
                {startingSlug === scenario.slug
                  ? "Starting conversation..."
                  : `Start ${selectedMode} conversation`}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
