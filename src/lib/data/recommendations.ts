import { formatLevelLabel, LEARNING_GOALS } from "@/lib/constants/catalog";
import type { Conversation, LearningPreferences, Scenario } from "@/types/domain";

export interface LearningRecommendation {
  id: string;
  title: string;
  description: string;
  href: string;
  actionLabel: string;
}

export function buildLearningRecommendations(params: {
  scenarios: Scenario[];
  conversations: Conversation[];
  preferences: LearningPreferences | null;
  vocabularySavedCount: number;
  vocabularyLearnedCount: number;
}): LearningRecommendation[] {
  const {
    scenarios,
    conversations,
    preferences,
    vocabularySavedCount,
    vocabularyLearnedCount,
  } = params;

  const recommendations: LearningRecommendation[] = [];
  const completedTitles = new Set(
    conversations.filter((c) => c.status === "completed").map((c) => c.title)
  );

  // 1. Recommend next uncompleted scenario matching user's goals or comfort level
  const nextScenario =
    scenarios.find((s) => !completedTitles.has(s.title)) ?? scenarios[0];

  if (nextScenario) {
    recommendations.push({
      id: "next-scenario",
      title: `Try "${nextScenario.title}"`,
      description: `Matched for ${formatLevelLabel(
        preferences?.estimatedLevel ?? nextScenario.recommendedLevel
      )} comfort (~${nextScenario.estimatedMinutes} min) to keep building real speaking flow.`,
      href: "/practice",
      actionLabel: "Open scenarios",
    });
  }

  // 2. Vocabulary review backlog recommendation
  const unlearnedCount = Math.max(0, vocabularySavedCount - vocabularyLearnedCount);
  if (unlearnedCount > 0) {
    recommendations.push({
      id: "vocab-review",
      title: `Review ${unlearnedCount} saved ${unlearnedCount === 1 ? "phrase" : "phrases"}`,
      description:
        "Quick flashcard or quiz review helps turn phrases from your conversations into natural speaking habits.",
      href: "/vocabulary",
      actionLabel: "Review vocabulary",
    });
  }

  // 3. Goal-aligned recommendation
  const primaryGoal = preferences?.learningGoals[0];
  if (primaryGoal) {
    const goalMeta = LEARNING_GOALS.find((g) => g.value === primaryGoal);
    if (goalMeta) {
      recommendations.push({
        id: "goal-focus",
        title: `Focus area: ${goalMeta.label}`,
        description: goalMeta.description,
        href: "/practice",
        actionLabel: "Practise goal",
      });
    }
  }

  if (recommendations.length < 2) {
    recommendations.push({
      id: "voice-practice",
      title: "Practise aloud with voice mode",
      description:
        "Use the microphone button inside any conversation (when supported by your browser) to practise speaking naturally.",
      href: "/practice",
      actionLabel: "Start speaking",
    });
  }

  return recommendations.slice(0, 3);
}
