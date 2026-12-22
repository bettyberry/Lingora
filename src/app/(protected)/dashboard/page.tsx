import {
  ArrowRight,
  Bell,
  BookOpen,
  Flame,
  Lightbulb,
  Sparkles,
  Star,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ConversationPath } from "@/components/dashboard/conversation-path";
import {
  ProgressOverviewCard,
  type WeeklyBarItem,
} from "@/components/dashboard/progress-overview-card";
import { StartScenarioButton } from "@/components/dashboard/start-scenario-button";
import { SampleConversationPreview } from "@/components/landing/sample-conversation-preview";
import { DEFAULT_SCENARIOS, formatLevelLabel, getLanguageName } from "@/lib/constants/catalog";
import {
  getPreviewConversations,
  getPreviewProfileAndPreferences,
  getPreviewProgressSummary,
} from "@/lib/data/preview-data";
import {
  getProfileAndPreferences,
  getProgressSummary,
  getRecentConversations,
  getScenariosCatalog,
  resolveUserDisplayName,
} from "@/lib/data/queries";
import { isSupabaseConfigured } from "@/lib/env";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import type { DailyProgress } from "@/types/domain";

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function computeStreakDays(dailyProgress: DailyProgress[]): number {
  if (dailyProgress.length === 0) return 0;

  const activeDates = new Set(
    dailyProgress
      .filter(
        (item) =>
          item.practiceSeconds > 0 ||
          item.sessionsCompleted > 0 ||
          item.messagesSent > 0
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
      // If nothing logged yet today, check whether yesterday started an active streak
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

function buildWeeklyBars(dailyProgress: DailyProgress[]): WeeklyBarItem[] {
  const byDate = new Map(dailyProgress.map((item) => [item.practiceDate, item]));
  const rawDays: Array<{ label: string; minutes: number }> = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - offset);
    const isoDate = date.toISOString().slice(0, 10);
    const entry = byDate.get(isoDate);
    const minutes = Math.round((entry?.practiceSeconds ?? 0) / 60);
    const label = WEEKDAY_SHORT[date.getUTCDay()] ?? "";
    rawDays.push({ label: label.slice(0, 1), minutes });
  }

  const maxMinutes = Math.max(15, ...rawDays.map((d) => d.minutes));
  return rawDays.map((day) => ({
    label: day.label,
    minutes: day.minutes,
    heightPercent:
      day.minutes > 0 ? Math.min(100, Math.round((day.minutes / maxMinutes) * 100)) : 0,
  }));
}

export default async function DashboardPage() {
  const preview = getPreviewProfileAndPreferences();
  let profileData = preview.profile;
  let preferencesData = preview.preferences;
  let scenarios = [...DEFAULT_SCENARIOS];
  let recentConversations = getPreviewConversations();
  let progress = getPreviewProgressSummary();

  if (isSupabaseConfigured()) {
    const auth = await getAuthenticatedContext();
    if (!auth) {
      redirect("/auth/sign-in");
    }

    const [{ profile, preferences }, dbScenarios, dbConversations, dbProgress] =
      await Promise.all([
        getProfileAndPreferences(auth.supabase, auth.user.id),
        getScenariosCatalog(auth.supabase, "en"),
        getRecentConversations(auth.supabase, auth.user.id, 12),
        getProgressSummary(auth.supabase, auth.user.id),
      ]);

    const resolvedName = resolveUserDisplayName({
      profileName: profile?.preferredName,
      metadataName: auth.user.user_metadata?.preferred_name,
      email: auth.user.email,
    });

    if (profile) {
      profileData = {
        ...profile,
        preferredName: resolvedName,
      };
    } else {
      profileData = {
        ...preview.profile,
        id: auth.user.id,
        preferredName: resolvedName,
      };
    }

    if (preferences) {
      preferencesData = preferences;
    }

    scenarios = dbScenarios;
    recentConversations = dbConversations;
    progress = dbProgress;
  }

  const displayName = resolveUserDisplayName({
    profileName: profileData.preferredName,
  });
  const targetLanguage = getLanguageName(preferencesData.targetLanguageCode);
  const explanationLanguage = getLanguageName(preferencesData.explanationLanguageCode);
  const currentLevel = formatLevelLabel(preferencesData.estimatedLevel);

  const completedTitles = recentConversations
    .filter((c) => c.status === "completed")
    .map((c) => c.title);

  const uniqueCompletedUnits = new Set(completedTitles).size;
  const pathCompletionPct = Math.min(
    100,
    Math.round((uniqueCompletedUnits / Math.max(1, scenarios.length)) * 100)
  );

  const nextScenario =
    scenarios.find((s) => !completedTitles.includes(s.title)) ?? scenarios[0]!;
  const nextUnitNumber =
    Math.max(0, scenarios.findIndex((s) => s.slug === nextScenario.slug)) + 1;

  const todayIso = new Date().toISOString().slice(0, 10);
  const todayEntry = progress.recentDailyProgress.find(
    (entry) => entry.practiceDate === todayIso
  );
  const todayMinutes = Math.round((todayEntry?.practiceSeconds ?? 0) / 60);
  const dailyGoalMinutes = 15;
  const dailyGoalPct = Math.min(
    100,
    Math.round((todayMinutes / dailyGoalMinutes) * 100)
  );

  const streakDays = computeStreakDays(progress.recentDailyProgress);
  const xpPoints =
    progress.completedSessions * 50 +
    progress.totalPracticeMinutes * 10 +
    progress.vocabularyLearnedCount * 15;
  const weeklyBars = buildWeeklyBars(progress.recentDailyProgress);
  const initials = displayName[0]?.toUpperCase() ?? "L";

  return (
    <div className="space-y-6">
      {/* Top Greeting & Gamified Stats Bar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1E1740] sm:text-[28px]">
            Welcome back, {displayName}! 👋
          </h1>
          <p className="mt-0.5 text-sm text-[#5C567A]">
            Let&apos;s keep the streak alive! Practising {targetLanguage} with{" "}
            {explanationLanguage} notes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F8DFC6] bg-white px-3.5 py-1.5 text-xs font-bold text-[#1E1740] shadow-2xs">
            <Flame
              className="h-4 w-4 fill-[#FF7A1A] text-[#FF7A1A]"
              aria-hidden="true"
            />
            <span>{streakDays} Day Streak</span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FBE8B8] bg-white px-3.5 py-1.5 text-xs font-bold text-[#1E1740] shadow-2xs">
            <Star
              className="h-4 w-4 fill-[#FFC024] text-[#FFC024]"
              aria-hidden="true"
            />
            <span>{xpPoints} XP</span>
          </div>

          <Link
            href="/history"
            aria-label="View progress updates"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E6E0F8] bg-white text-[#5C567A] shadow-2xs transition-colors hover:text-[#653AE4]"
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

      {/* Main 2-Column Dashboard Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Column: Continue Learning + Daily Goal + 4 Action Tiles */}
        <div className="space-y-5 lg:col-span-8">
          {/* Continue Learning Card with Visible Scenic Landmarks */}
          <div className="relative overflow-hidden rounded-[26px] border border-[#E8E2FA] bg-white shadow-[0_10px_30px_rgba(107,76,230,0.08)] sm:min-h-[196px]">
            <div
              className="pointer-events-none absolute inset-y-0 right-0 hidden w-[68%] sm:block"
              aria-hidden="true"
            >
              <Image
                src="/images/lingora-landmarks.jpg"
                alt="Pastel landmarks illustration showing the Eiffel Tower, Big Ben, river, and bridge"
                fill
                priority
                sizes="(max-width: 1024px) 68vw, 520px"
                className="object-cover object-[42%_60%]"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-white from-0% via-white/30 via-26% to-transparent to-52%" />
            </div>

            <div className="relative z-10 p-6 sm:max-w-[48%] sm:p-7">
              <h2 className="text-xl font-extrabold text-[#1E1740]">
                Continue Learning
              </h2>
              <p className="mt-1 text-xs font-semibold text-[#5C567A]">
                Unit {nextUnitNumber} •{" "}
                {formatLevelLabel(nextScenario.recommendedLevel)}
              </p>
              <h3 className="mt-1.5 text-lg font-bold text-[#1E1740] sm:text-xl">
                {nextScenario.title}
              </h3>

              <div className="mt-5">
                <StartScenarioButton
                  scenarioSlug={nextScenario.slug}
                  label="Continue"
                  previewMode={!isSupabaseConfigured()}
                />
              </div>
            </div>

            <div className="relative h-36 w-full sm:hidden" aria-hidden="true">
              <Image
                src="/images/lingora-landmarks.jpg"
                alt=""
                fill
                priority
                sizes="100vw"
                className="object-cover object-[42%_62%]"
              />
              <div className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-white to-transparent" />
            </div>
          </div>

          {/* Your Daily Goal Progress Card */}
          <div className="rounded-[24px] border border-[#E8E2FA] bg-white p-5 shadow-[0_8px_24px_rgba(107,76,230,0.06)]">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-extrabold text-[#1E1740]">
                Your Daily Goal
              </h2>
              <span className="rounded-full bg-[#EFEBF9] px-3 py-0.5 text-[11px] font-bold text-[#432C9E]">
                {currentLevel}
              </span>
            </div>

            <div className="mt-3 flex items-center gap-4">
              <div className="relative h-14 w-14 shrink-0">
                <Image
                  src="/images/lingora-owl-hero.png"
                  alt=""
                  fill
                  sizes="56px"
                  className="object-contain"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-base font-extrabold text-[#1E1740]">
                  {todayMinutes} / {dailyGoalMinutes} min
                </p>
                <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-[#EFEBF9]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#653AE4] to-[#8C64F7] transition-all duration-300"
                    style={{ width: `${Math.max(8, dailyGoalPct)}%` }}
                  />
                </div>
              </div>

              <span className="shrink-0 rounded-2xl bg-[#EFEBF9] px-4 py-2 text-base font-extrabold text-[#432C9E]">
                {dailyGoalPct}%
              </span>
            </div>
          </div>

          {/* 4 Quick Action Tiles */}
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            <Link
              href="/vocabulary"
              className="group flex flex-col items-center justify-center rounded-[22px] border border-[#E8E2FA] bg-white px-3 py-4 text-center shadow-[0_6px_20px_rgba(107,76,230,0.05)] transition-all hover:-translate-y-0.5 hover:border-[#CFC3F5]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF4D6] text-[#F59E0B] transition-transform group-hover:scale-105">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="mt-2.5 text-xs font-bold leading-snug text-[#1E1740]">
                Vocabulary
                <br />
                Review
              </span>
            </Link>

            <Link
              href="/history"
              className="group flex flex-col items-center justify-center rounded-[22px] border border-[#E8E2FA] bg-white px-3 py-4 text-center shadow-[0_6px_20px_rgba(107,76,230,0.05)] transition-all hover:-translate-y-0.5 hover:border-[#CFC3F5]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E3F5FD] text-[#0EA5E9] transition-transform group-hover:scale-105">
                <Lightbulb className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="mt-2.5 text-xs font-bold leading-snug text-[#1E1740]">
                Grammar
                <br />
                Tips
              </span>
            </Link>

            <Link
              href="/practice"
              className="group flex flex-col items-center justify-center rounded-[22px] border border-[#E8E2FA] bg-white px-3 py-4 text-center shadow-[0_6px_20px_rgba(107,76,230,0.05)] transition-all hover:-translate-y-0.5 hover:border-[#CFC3F5]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EFEBF9] text-[#653AE4] transition-transform group-hover:scale-105">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="mt-2.5 text-xs font-bold leading-snug text-[#1E1740]">
                AI Practice
              </span>
            </Link>

            <Link
              href="/settings"
              className="group flex flex-col items-center justify-center rounded-[22px] border border-[#E8E2FA] bg-white px-3 py-4 text-center shadow-[0_6px_20px_rgba(107,76,230,0.05)] transition-all hover:-translate-y-0.5 hover:border-[#CFC3F5]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F6F4FF] text-[#1E1740] transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="mt-2.5 text-xs font-bold leading-snug text-[#1E1740]">
                More
              </span>
            </Link>
          </div>
        </div>

        {/* Right Column: Circular Progress Ring + Weekly Activity Chart */}
        <div className="lg:col-span-4">
          <ProgressOverviewCard
            overallPercent={pathCompletionPct}
            weeklyBars={weeklyBars}
            completedSessions={progress.completedSessions}
            vocabularyLearnedCount={progress.vocabularyLearnedCount}
          />
        </div>
      </div>

      {/* Interactive Chat Practice Preview Card with Peeking Owl */}
      <section className="pt-1">
        <SampleConversationPreview
          showMascot
          ctaHref="/practice"
          heading="See how a Lingora chat feels"
          subheading="Toggle between Amharic and English gentle explanation notes."
          userInitials={initials}
        />
      </section>

      {/* Full Scenario Path */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#1E1740]">
            Conversation Scenarios
          </h2>
          <Link
            href="/history"
            className="text-xs font-semibold text-[#653AE4] hover:underline"
          >
            View history →
          </Link>
        </div>

        <ConversationPath
          scenarios={scenarios}
          completedTitles={completedTitles}
          nextRecommendedSlug={nextScenario.slug}
          previewMode={!isSupabaseConfigured()}
        />
      </section>
    </div>
  );
}
