"use client";

import {
  ArrowRight,
  Briefcase,
  Check,
  Coffee,
  Compass,
  GraduationCap,
  MessageCircle,
  Sparkles,
  Users,
  Utensils,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formatLevelLabel } from "@/lib/constants/catalog";
import type { Scenario } from "@/types/domain";

interface ConversationPathProps {
  scenarios: Scenario[];
  completedTitles: string[];
  nextRecommendedSlug: string;
  previewMode?: boolean;
}

const CATEGORY_ICON_MAP = {
  everyday: Coffee,
  career: Briefcase,
  academic: GraduationCap,
  travel: Compass,
};

function getScenarioIcon(slug: string, category: Scenario["category"]) {
  if (slug.includes("restaurant") || slug.includes("food")) return Utensils;
  if (slug.includes("colleague")) return Users;
  if (slug.includes("introducing")) return MessageCircle;
  return CATEGORY_ICON_MAP[category] ?? Sparkles;
}

export function ConversationPath({
  scenarios,
  completedTitles,
  nextRecommendedSlug,
  previewMode = false,
}: ConversationPathProps) {
  const router = useRouter();
  const [startingSlug, setStartingSlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleStart(slug: string) {
    if (previewMode) {
      router.push(`/practice/preview-${slug}`);
      return;
    }

    setStartingSlug(slug);
    setError(null);
    try {
      const response = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenarioSlug: slug }),
      });

      const data = (await response.json()) as {
        conversationId?: string;
        error?: string;
      };
      if (!response.ok || !data.conversationId) {
        setError(data.error ?? "Unable to start this conversation.");
        return;
      }
      router.push(`/practice/${data.conversationId}`);
    } catch {
      setError("Network error starting conversation.");
    } finally {
      setStartingSlug(null);
    }
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p role="alert" className="rounded-2xl bg-[#D94A4A]/10 px-4 py-3 text-sm text-[#9B2C2C]">
          {error}
        </p>
      ) : null}

      {scenarios.map((scenario, idx) => {
        const isCompleted = completedTitles.includes(scenario.title);
        const isNext = scenario.slug === nextRecommendedSlug;
        const Icon = getScenarioIcon(scenario.slug, scenario.category);
        const isLoading = startingSlug === scenario.slug;

        return (
          <div
            key={scenario.slug}
            className={`flex flex-col justify-between gap-3 rounded-[22px] border p-4 transition-colors sm:flex-row sm:items-center sm:px-5 sm:py-4 ${isNext
              ? "border-[#6B4CE6]/45 bg-[#EFEBF9]"
              : "border-[#E8E2FA] bg-white hover:border-[#CFC3F5]"
              }`}
          >
            <div className="flex items-start gap-3.5 sm:items-center">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${isCompleted
                  ? "bg-[#6B4CE6]/15 text-[#6B4CE6]"
                  : isNext
                    ? "bg-[#6B4CE6] text-white"
                    : "bg-[#F6F4FF] text-[#6B4CE6]"
                  }`}
              >
                {isCompleted ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Icon className="h-4 w-4" aria-hidden="true" />
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold text-[#5C567A]">
                    Unit {idx + 1} · {formatLevelLabel(scenario.recommendedLevel)}
                  </span>
                  {isNext ? (
                    <span className="rounded-full bg-[#6B4CE6] px-2.5 py-0.5 text-[10px] font-bold text-white">
                      Up next
                    </span>
                  ) : isCompleted ? (
                    <span className="rounded-full bg-[#FFB020]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#9A6500]">
                      Practised
                    </span>
                  ) : null}
                </div>
                <h3 className="mt-0.5 text-sm font-bold text-[#1E1740] sm:text-base">
                  {scenario.title}
                </h3>
                <p className="mt-0.5 text-xs text-[#5C567A]">
                  {scenario.description}
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant={isNext ? "primary" : "outline"}
              size="sm"
              disabled={startingSlug !== null}
              onClick={() => handleStart(scenario.slug)}
              className="shrink-0"
            >
              {isLoading ? "Opening..." : isCompleted ? "Practise again" : "Start"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        );
      })}
    </div>
  );
}

