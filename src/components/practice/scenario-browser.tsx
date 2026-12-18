"use client";

import { ArrowRight, Clock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  formatLevelLabel,
  PROFICIENCY_LEVELS,
} from "@/lib/constants/catalog";
import type { ProficiencyLevel, Scenario } from "@/types/domain";

interface ScenarioBrowserProps {
  scenarios: Scenario[];
  defaultLevel: ProficiencyLevel;
  defaultExplanationLang: "am" | "en";
}

const CATEGORIES = [
  { id: "all", label: "All scenarios" },
  { id: "everyday", label: "Everyday" },
  { id: "career", label: "Career & Interviews" },
  { id: "academic", label: "University & Scholarships" },
  { id: "travel", label: "Travel" },
] as const;

export function ScenarioBrowser({
  scenarios,
  defaultLevel,
  defaultExplanationLang,
}: ScenarioBrowserProps) {
  const router = useRouter();
  const [category, setCategory] = useState<string>("all");
  const [selectedLevel, setSelectedLevel] =
    useState<ProficiencyLevel>(defaultLevel);
  const [explanationLang, setExplanationLang] = useState<"am" | "en">(
    defaultExplanationLang
  );
  const [startingSlug, setStartingSlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered =
    category === "all"
      ? scenarios
      : scenarios.filter((s) => s.category === category);

  async function startScenario(scenarioSlug: string) {
    setStartingSlug(scenarioSlug);
    setError(null);
    try {
      const response = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenarioSlug,
          difficultyLevel: selectedLevel,
          explanationLanguageCode: explanationLang,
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
      router.push(`/practice/${data.conversationId}`);
    } catch {
      setError("Network error while starting conversation.");
    } finally {
      setStartingSlug(null);
    }
  }

  return (
    <div className="space-y-6">
      <Card tone="sand" className="p-5 sm:p-6">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="session-level"
              className="block text-xs font-bold uppercase tracking-wider text-[#432C9E]"
            >
              Comfort level for this session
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
      </Card>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Scenario categories">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={category === cat.id}
            onClick={() => setCategory(cat.id)}
            className={`rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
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

              {scenario.persona ? (
                <p className="mt-4 text-xs text-[#5C567A]">
                  Partner:{" "}
                  <strong className="font-semibold text-[#1E1740]">
                    {scenario.persona.name}
                  </strong>{" "}
                  — {scenario.persona.roleTitle}
                </p>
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
                  : "Begin conversation"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
