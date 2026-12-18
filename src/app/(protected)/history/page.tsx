import { ArrowRight, BookOpen, CheckCircle2, Clock, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ConfidenceCheckinCard } from "@/components/history/confidence-checkin";
import { HistoryList } from "@/components/history/history-list";
import { Card } from "@/components/ui/card";
import { DEFAULT_SCENARIOS, formatLevelLabel, LEARNING_GOALS } from "@/lib/constants/catalog";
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
} from "@/lib/data/queries";
import { buildLearningRecommendations } from "@/lib/data/recommendations";
import { isSupabaseConfigured } from "@/lib/env";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import type { ConfidenceCheckIn } from "@/types/domain";

export default async function HistoryPage() {
  let preferences = getPreviewProfileAndPreferences().preferences;
  let conversations = getPreviewConversations();
  let progress = getPreviewProgressSummary();
  let scenarios = [...DEFAULT_SCENARIOS];
  let confidenceHistory: ConfidenceCheckIn[] = [
    {
      score: 4,
      note: "Felt comfortable speaking in Everyday Conversations",
      recordedAt: new Date().toISOString(),
    },
  ];
  const previewMode = !isSupabaseConfigured();

  if (!previewMode) {
    const auth = await getAuthenticatedContext();
    if (!auth) {
      redirect("/auth/sign-in");
    }

    const [{ preferences: dbPrefs }, dbConversations, dbProgress, dbScenarios] =
      await Promise.all([
        getProfileAndPreferences(auth.supabase, auth.user.id),
        getRecentConversations(auth.supabase, auth.user.id, 50),
        getProgressSummary(auth.supabase, auth.user.id),
        getScenariosCatalog(auth.supabase, "en"),
      ]);
    if (dbPrefs) {
      preferences = dbPrefs;
    }
    conversations = dbConversations;
    progress = dbProgress;
    scenarios = dbScenarios;
    confidenceHistory = Array.isArray(auth.user.user_metadata?.confidence_history)
      ? (auth.user.user_metadata.confidence_history as ConfidenceCheckIn[])
      : [];
  }

  const recommendations = buildLearningRecommendations({
    scenarios,
    conversations,
    preferences,
    vocabularySavedCount: progress.vocabularySavedCount,
    vocabularyLearnedCount: progress.vocabularyLearnedCount,
  });

  const activeGoals = (preferences?.learningGoals ?? []).map(
    (g) => LEARNING_GOALS.find((item) => item.value === g)?.label ?? g
  );

  const completedTitles = new Set(
    conversations.filter((c) => c.status === "completed").map((c) => c.title)
  );
  const journeyPct = Math.min(
    100,
    Math.round((completedTitles.size / Math.max(1, scenarios.length)) * 100)
  );

  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (journeyPct / 100) * ringCircumference;

  const dailySeries = [...progress.recentDailyProgress]
    .slice(0, 7)
    .reverse()
    .map((row) => ({
      label: new Date(row.practiceDate).toLocaleDateString("en-US", {
        weekday: "short",
      }),
      minutes: Math.round(row.practiceSeconds / 60),
    }));

  const maxMinutes = Math.max(10, ...dailySeries.map((d) => d.minutes));
  const chartPoints =
    dailySeries.length > 0
      ? dailySeries.map((item, idx) => {
          const x =
            dailySeries.length === 1
              ? 160
              : 24 + (idx / (dailySeries.length - 1)) * 272;
          const y = 96 - (item.minutes / maxMinutes) * 72;
          return { x, y, ...item };
        })
      : [];

  const polylinePath = chartPoints.map((p) => `${p.x},${p.y}`).join(" ");
  const areaPath =
    chartPoints.length > 1
      ? `${chartPoints[0]!.x},96 ${polylinePath} ${chartPoints[chartPoints.length - 1]!.x},96`
      : "";

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-2xl font-bold text-[#1E1740] sm:text-3xl">
          Your Progress
        </h1>
        <p className="mt-1 text-sm text-[#5C567A]">
          Small steps. Big progress. Comfort levels are personal guides, not official
          CEFR scores.
        </p>
      </div>

      {/* Circular Purple Ring + Journey Chart */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-6">
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
              <svg className="h-32 w-32 -rotate-90" viewBox="0 0 112 112">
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
                  stroke="#6B4CE6"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className="absolute text-center">
                <p className="text-2xl font-extrabold text-[#1E1740]">
                  {journeyPct}%
                </p>
                <p className="text-[10px] font-medium text-[#5C567A]">
                  Overall Progress
                </p>
              </div>
            </div>

            <div className="w-full space-y-3.5">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF4D6] text-[#F59E0B]">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#1E1740]">
                    {progress.totalPracticeMinutes} min
                  </p>
                  <p className="text-xs text-[#5C567A]">Learning Time</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFEBF9] text-[#6B4CE6]">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#1E1740]">
                    {progress.vocabularyLearnedCount} / {progress.vocabularySavedCount}
                  </p>
                  <p className="text-xs text-[#5C567A]">Words Learned</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFEFE6] text-[#EA580C]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#1E1740]">
                    {progress.completedSessions}
                  </p>
                  <p className="text-xs text-[#5C567A]">
                    Sessions ({formatLevelLabel(preferences?.estimatedLevel ?? "beginner")})
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-6 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1E1740]">
              Your Learning Journey
            </h2>
            <span className="text-xs font-medium text-[#5C567A]">
              Recent practice days
            </span>
          </div>

          {chartPoints.length === 0 ? (
            <div className="mt-6 flex h-28 items-center justify-center rounded-2xl bg-[#FAF9FF] px-4 text-center text-xs text-[#5C567A]">
              Complete your first conversation to see your daily speaking minutes here.
            </div>
          ) : (
            <div className="mt-4">
              <svg viewBox="0 0 320 120" className="h-32 w-full">
                <defs>
                  <linearGradient id="lingoraChartFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6B4CE6" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#6B4CE6" stopOpacity="0.01" />
                  </linearGradient>
                </defs>
                <line x1="20" y1="96" x2="300" y2="96" stroke="#EAE4FB" strokeWidth="1" />
                <line x1="20" y1="60" x2="300" y2="60" stroke="#EAE4FB" strokeDasharray="3 3" strokeWidth="1" />
                <line x1="20" y1="24" x2="300" y2="24" stroke="#EAE4FB" strokeDasharray="3 3" strokeWidth="1" />

                {chartPoints.length > 1 ? (
                  <>
                    <polygon fill="url(#lingoraChartFill)" points={areaPath} />
                    <polyline
                      fill="none"
                      stroke="#6B4CE6"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={polylinePath}
                    />
                  </>
                ) : null}

                {chartPoints.map((pt, i) => (
                  <g key={i}>
                    <circle cx={pt.x} cy={pt.y} r="4.5" fill="#6B4CE6" stroke="#FFFFFF" strokeWidth="1.5" />
                    <text
                      x={pt.x}
                      y="114"
                      textAnchor="middle"
                      fontSize="10"
                      fill="#5C567A"
                    >
                      {pt.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          )}
        </Card>
      </div>

      {/* Owl Encouragement Banner matching reference bottom */}
      <Card tone="sand" className="p-5">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-[#DDD4F6] bg-white">
              <Image
                src="/images/lingora-owl-hero.png"
                alt=""
                fill
                className="object-contain p-1"
              />
            </div>
            <div>
              <p className="text-sm font-bold text-[#1E1740]">
                Keep going to reach your goal!
              </p>
              <p className="mt-0.5 text-xs text-[#5C567A]">
                Every calm conversation builds speaking confidence—one turn at a time.
              </p>
            </div>
          </div>

          {activeGoals.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {activeGoals.slice(0, 3).map((goal) => (
                <span
                  key={goal}
                  className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#432C9E]"
                >
                  {goal}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </Card>

      <ConfidenceCheckinCard
        initialHistory={confidenceHistory}
        previewMode={previewMode}
      />

      {/* Personalized Learning Recommendations */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-[#1E1740]">
          <Sparkles className="h-4 w-4 text-[#653AE4]" aria-hidden="true" />
          Recommended next steps
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {recommendations.map((rec) => (
            <Card key={rec.id} className="flex flex-col justify-between p-5">
              <div>
                <h3 className="text-sm font-bold text-[#1E1740]">{rec.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5C567A]">
                  {rec.description}
                </p>
              </div>
              <div className="mt-4">
                <Link
                  href={rec.href}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#653AE4] hover:underline"
                >
                  {rec.actionLabel}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#1E1740]">Saved conversations</h2>
        <HistoryList initialConversations={conversations} previewMode={previewMode} />
      </section>
    </div>
  );
}
