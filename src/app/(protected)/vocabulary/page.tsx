import { redirect } from "next/navigation";
import { VocabularyManager } from "@/components/vocabulary/vocabulary-manager";
import {
  getPreviewProfileAndPreferences,
  getPreviewProgressSummary,
  getPreviewVocabularyEntries,
} from "@/lib/data/preview-data";
import {
  getProfileAndPreferences,
  getProgressSummary,
  getUserVocabularyEntries,
  resolveUserDisplayName,
} from "@/lib/data/queries";
import { isSupabaseConfigured } from "@/lib/env";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import type { DailyProgress } from "@/types/domain";

function computeStreakDays(dailyProgress: DailyProgress[]): number {
  if (dailyProgress.length === 0) return 0;
  const activeDates = new Set(
    dailyProgress
      .filter(
        (item) =>
          item.practiceSeconds > 0 ||
          item.sessionsCompleted > 0 ||
          item.messagesSent > 0 ||
          item.wordsSaved > 0 ||
          item.wordsLearned > 0
      )
      .map((item) => item.practiceDate)
  );

  let streak = 0;
  const cursor = new Date();
  for (let i = 0; i < 30; i += 1) {
    const isoDate = cursor.toISOString().slice(0, 10);
    if (activeDates.has(isoDate)) {
      streak += 1;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    } else if (i === 0) {
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export default async function VocabularyPage() {
  const preview = getPreviewProfileAndPreferences();
  let profile = preview.profile;
  let preferences = preview.preferences;
  let entries = getPreviewVocabularyEntries();
  let progress = getPreviewProgressSummary();
  const previewMode = !isSupabaseConfigured();

  let displayName = resolveUserDisplayName({
    profileName: profile.preferredName,
  });

  if (!previewMode) {
    const auth = await getAuthenticatedContext();
    if (!auth) {
      redirect("/auth/sign-in");
    }

    const [{ profile: dbProfile, preferences: dbPrefs }, dbEntries, dbProgress] =
      await Promise.all([
        getProfileAndPreferences(auth.supabase, auth.user.id),
        getUserVocabularyEntries(auth.supabase, auth.user.id),
        getProgressSummary(auth.supabase, auth.user.id),
      ]);
    if (dbProfile) profile = dbProfile;
    if (dbPrefs) preferences = dbPrefs;
    entries = dbEntries;
    progress = dbProgress;
    displayName = resolveUserDisplayName({
      profileName: dbProfile?.preferredName,
      metadataName: auth.user.user_metadata?.preferred_name,
      email: auth.user.email,
    });
  }

  const streakDays = computeStreakDays(progress.recentDailyProgress);
  const xpPoints =
    progress.completedSessions * 50 +
    progress.totalPracticeMinutes * 10 +
    progress.vocabularyLearnedCount * 15;

  return (
    <VocabularyManager
      initialEntries={entries}
      explanationLanguageCode={preferences?.explanationLanguageCode ?? "en"}
      displayName={displayName}
      streakDays={streakDays}
      xpPoints={xpPoints}
      previewMode={previewMode}
    />
  );
}
