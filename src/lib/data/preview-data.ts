import { DEFAULT_SCENARIOS } from "@/lib/constants/catalog";
import type {
  Conversation,
  DailyProgress,
  LearningPreferences,
  UserProfile,
  UserVocabularyEntry,
} from "@/types/domain";

function isoDaysAgo(daysAgo: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - daysAgo);
  return date.toISOString().slice(0, 10);
}

export function getPreviewProfileAndPreferences(): {
  profile: UserProfile;
  preferences: LearningPreferences;
} {
  const now = new Date().toISOString();
  return {
    profile: {
      id: "preview-user",
      preferredName: "Alex",
      onboardingCompleted: true,
      transcriptRetentionDays: 90,
      aiDisclosureAcceptedAt: now,
      createdAt: now,
      updatedAt: now,
    },
    preferences: {
      id: "preview-prefs",
      userId: "preview-user",
      explanationLanguageCode: "am",
      targetLanguageCode: "en",
      proficiencyLevel: "intermediate",
      estimatedLevel: "intermediate",
      learningGoals: ["everyday_communication", "job_interviews"],
      learningStyle: "gentle_conversation",
      createdAt: now,
      updatedAt: now,
    },
  };
}

export function getPreviewConversations(): Conversation[] {
  const completedScenarios = DEFAULT_SCENARIOS.slice(1, 6);
  return completedScenarios.map((scenario, idx) => {
    const started = new Date();
    started.setUTCDate(started.getUTCDate() - (idx + 1));
    const startedIso = started.toISOString();
    return {
      id: `preview-conv-${idx + 1}`,
      userId: "preview-user",
      scenarioId: scenario.id,
      personaId: scenario.personaId,
      targetLanguageCode: "en",
      explanationLanguageCode: "am",
      difficultyLevel: scenario.recommendedLevel,
      title: scenario.title,
      status: "completed",
      durationSeconds: 480 + idx * 60,
      messageCount: 10,
      aiProviderUsed: "demo-local",
      startedAt: startedIso,
      endedAt: startedIso,
      createdAt: startedIso,
      updatedAt: startedIso,
      scenario,
      persona: scenario.persona ?? null,
    };
  });
}

export function getPreviewProgressSummary(): {
  totalSessions: number;
  completedSessions: number;
  totalPracticeMinutes: number;
  vocabularySavedCount: number;
  vocabularyLearnedCount: number;
  recentDailyProgress: DailyProgress[];
} {
  const minutesByDayOffset = [12, 8, 10, 14, 15, 18, 22];
  const recentDailyProgress: DailyProgress[] = minutesByDayOffset.map(
    (minutes, daysAgo) => ({
      id: `preview-day-${daysAgo}`,
      userId: "preview-user",
      practiceDate: isoDaysAgo(daysAgo),
      sessionsCompleted: daysAgo === 0 ? 1 : 2,
      practiceSeconds: minutes * 60,
      messagesSent: 8 + (6 - daysAgo) * 2,
      wordsSaved: 2,
      wordsLearned: 1,
    })
  );

  return {
    totalSessions: 6,
    completedSessions: 5,
    totalPracticeMinutes: 99,
    vocabularySavedCount: 14,
    vocabularyLearnedCount: 8,
    recentDailyProgress,
  };
}

export function getPreviewVocabularyEntries(): UserVocabularyEntry[] {
  const now = new Date().toISOString();
  return [
    {
      id: "preview-vocab-1",
      userId: "preview-user",
      vocabularyId: "vocab-1",
      sourceConversationId: null,
      status: "learned",
      personalNote: "Great for opening an interview answer calmly.",
      reviewCount: 4,
      lastReviewedAt: now,
      learnedAt: now,
      createdAt: now,
      updatedAt: now,
      vocabulary: {
        id: "vocab-1",
        languageCode: "en",
        term: "collaborate closely",
        partOfSpeech: "verb phrase",
        definition: "To work together closely with teammates toward a shared goal.",
        exampleSentence:
          "Last year I collaborated closely with a small team to launch our booking tool.",
        explanationLanguageCode: "am",
        explanationTranslation: "ከቡድን አባላት ጋር በቅርበት አብሮ መስራት",
        createdAt: now,
      },
    },
    {
      id: "preview-vocab-2",
      userId: "preview-user",
      vocabularyId: "vocab-2",
      sourceConversationId: null,
      status: "reviewing",
      personalNote: null,
      reviewCount: 2,
      lastReviewedAt: now,
      learnedAt: null,
      createdAt: now,
      updatedAt: now,
      vocabulary: {
        id: "vocab-2",
        languageCode: "en",
        term: "walk me through",
        partOfSpeech: "phrasal verb",
        definition: "To explain something step by step in a clear, relaxed way.",
        exampleSentence:
          "Could you walk me through how you solved that testing challenge?",
        explanationLanguageCode: "am",
        explanationTranslation: "በደረጃ በደረጃ ግልጽ አድርጎ ማስረዳት",
        createdAt: now,
      },
    },
    {
      id: "preview-vocab-3",
      userId: "preview-user",
      vocabularyId: "vocab-3",
      sourceConversationId: null,
      status: "saved",
      personalNote: null,
      reviewCount: 0,
      lastReviewedAt: null,
      learnedAt: null,
      createdAt: now,
      updatedAt: now,
      vocabulary: {
        id: "vocab-3",
        languageCode: "en",
        term: "within walking distance",
        partOfSpeech: "idiom",
        definition: "Close enough to reach easily on foot.",
        exampleSentence: "The library is within walking distance from the station.",
        explanationLanguageCode: "am",
        explanationTranslation: "በእግር ሊደረስበት የሚችል ቅርብ ርቀት",
        createdAt: now,
      },
    },
  ];
}
