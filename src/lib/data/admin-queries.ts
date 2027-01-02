import type { SupabaseClient } from "@supabase/supabase-js";
import type { ProficiencyLevel } from "@/types/domain";

export type AdminGrowthRange = "7D" | "30D" | "90D" | "1Y";

export interface AdminGrowthPoint {
  label: string;
  users: number;
  sessions: number;
  messages: number;
}

export interface AdminSkillSlice {
  label: string;
  count: number;
  percent: number;
  color: string;
}

export interface AdminActivityItem {
  id: string;
  type: "session" | "user" | "interview" | "settings";
  text: string;
  createdAt: string;
}

export interface AdminSessionSummary {
  id: string;
  title: string;
  userId: string;
  userName: string;
  userEmail: string;
  status: string;
  messageCount: number;
  durationMinutes: number;
  updatedAt: string;
}

export interface AdminUserSummary {
  id: string;
  email: string;
  preferredName: string;
  role: "admin" | "learner";
  status: "active" | "suspended";
  proficiencyLevel: ProficiencyLevel;
  explanationLanguageCode: string;
  targetLanguageCode: string;
  learningGoals: string[];
  onboardingCompleted: boolean;
  transcriptRetentionDays: number;
  sessionsCount: number;
  completedSessionsCount: number;
  messagesCount: number;
  practiceMinutes: number;
  vocabularySavedCount: number;
  vocabularyLearnedCount: number;
  lastActiveAt: string | null;
  createdAt: string;
  recentConversations: Array<{
    id: string;
    title: string;
    status: string;
    messageCount: number;
    updatedAt: string;
  }>;
}

export interface AdminOverviewStats {
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  adminCount: number;
  totalSessions: number;
  totalMessages: number;
  totalPracticeMinutes: number;
  totalVocabularySaved: number;
  completionRate: number;
  avgSessionMinutes: number;
  trends: {
    users: number;
    sessions: number;
    completion: number;
    avgTime: number;
  };
  dailyActivity: Array<{
    label: string;
    date: string;
    messages: number;
    sessions: number;
  }>;
  growthSeries: Record<AdminGrowthRange, AdminGrowthPoint[]>;
  skillsBreakdown: AdminSkillSlice[];
  recentActivity: AdminActivityItem[];
  recentSessions: AdminSessionSummary[];
}

export interface AdminDashboardData {
  users: AdminUserSummary[];
  stats: AdminOverviewStats;
  previewMode: boolean;
  serviceRoleConfigured: boolean;
}

const SKILL_COLORS = ["#4C24C0", "#7C52EE", "#9978F6", "#B69FF9", "#D3C6FC"];

function classifySkillLabel(title: string): string {
  const t = title.toLowerCase();
  if (
    t.includes("full-stack") ||
    t.includes("fullstack") ||
    t.includes("interview")
  ) {
    return "Job Interviews";
  }
  if (t.includes("frontend") || t.includes("react") || t.includes("ui")) {
    return "Frontend Skills";
  }
  if (t.includes("backend") || t.includes("api") || t.includes("database")) {
    return "Backend Skills";
  }
  if (
    t.includes("meeting") ||
    t.includes("workplace") ||
    t.includes("colleague") ||
    t.includes("remote")
  ) {
    return "Workplace English";
  }
  if (
    t.includes("airport") ||
    t.includes("travel") ||
    t.includes("taxi") ||
    t.includes("restaurant") ||
    t.includes("cafe") ||
    t.includes("food")
  ) {
    return "Everyday & Travel";
  }
  if (t.includes("university") || t.includes("scholarship") || t.includes("academic")) {
    return "Academic English";
  }
  return "Other";
}

function buildSkillsBreakdown(titles: string[]): AdminSkillSlice[] {
  if (titles.length === 0) {
    return [
      { label: "Job Interviews", count: 0, percent: 45, color: SKILL_COLORS[0]! },
      { label: "Workplace English", count: 0, percent: 25, color: SKILL_COLORS[1]! },
      { label: "Everyday & Travel", count: 0, percent: 20, color: SKILL_COLORS[2]! },
      { label: "Other", count: 0, percent: 10, color: SKILL_COLORS[3]! },
    ];
  }

  const counts = new Map<string, number>();
  for (const title of titles) {
    const label = classifySkillLabel(title);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }

  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, 3);
  const restCount = sorted.slice(3).reduce((sum, [, c]) => sum + c, 0);
  if (restCount > 0) {
    const existingOther = top.find(([l]) => l === "Other");
    if (existingOther) {
      existingOther[1] += restCount;
    } else {
      top.push(["Other", restCount]);
    }
  }

  const total = titles.length;
  let assigned = 0;
  return top.map(([label, count], idx) => {
    const isLast = idx === top.length - 1;
    const rawPct = Math.round((count / total) * 100);
    const percent = isLast ? Math.max(0, 100 - assigned) : rawPct;
    assigned += percent;
    return {
      label,
      count,
      percent,
      color: SKILL_COLORS[idx % SKILL_COLORS.length]!,
    };
  });
}

function buildEmptyDailyActivity(): AdminOverviewStats["dailyActivity"] {
  const result: AdminOverviewStats["dailyActivity"] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - offset);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", {
      weekday: "short",
      timeZone: "UTC",
    });
    result.push({ label, date: iso, messages: 0, sessions: 0 });
  }
  return result;
}

function buildGrowthSeriesFromData(
  userCreatedDates: string[],
  convs: Array<{ updatedAt: string; messageCount: number }>
): Record<AdminGrowthRange, AdminGrowthPoint[]> {
  const now = Date.now();
  const buildBucketSeries = (
    bucketCount: number,
    stepDays: number,
    formatLabel: (d: Date) => string
  ): AdminGrowthPoint[] => {
    const points: AdminGrowthPoint[] = [];
    for (let i = bucketCount - 1; i >= 0; i -= 1) {
      const bucketEnd = now - i * stepDays * 86_400_000;
      const bucketStart = bucketEnd - stepDays * 86_400_000;
      const cumulativeUsers = userCreatedDates.filter(
        (iso) => new Date(iso).getTime() <= bucketEnd
      ).length;
      const bucketConvs = convs.filter((c) => {
        const ts = new Date(c.updatedAt).getTime();
        return ts > bucketStart && ts <= bucketEnd;
      });
      const messages = bucketConvs.reduce((s, c) => s + c.messageCount, 0);
      points.push({
        label: formatLabel(new Date(bucketEnd)),
        users: cumulativeUsers,
        sessions: bucketConvs.length,
        messages,
      });
    }
    return points;
  };

  return {
    "7D": buildBucketSeries(7, 1, (d) =>
      d.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" })
    ),
    "30D": buildBucketSeries(10, 3, (d) =>
      d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      })
    ),
    "90D": buildBucketSeries(12, 7.5, (d) =>
      d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      })
    ),
    "1Y": buildBucketSeries(12, 30, (d) =>
      d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" })
    ),
  };
}

export function getPreviewAdminDashboardData(): AdminDashboardData {
  const now = Date.now();
  const isoAgo = (days: number, mins = 0) =>
    new Date(now - days * 86_400_000 - mins * 60_000).toISOString();

  const users: AdminUserSummary[] = [
    {
      id: "preview-admin-1",
      email: "betelhem@lingora.local",
      preferredName: "Betelhem Tekle",
      role: "admin",
      status: "active",
      proficiencyLevel: "upper_intermediate",
      explanationLanguageCode: "am",
      targetLanguageCode: "en",
      learningGoals: ["job_interviews", "remote_work"],
      onboardingCompleted: true,
      transcriptRetentionDays: 90,
      sessionsCount: 18,
      completedSessionsCount: 15,
      messagesCount: 142,
      practiceMinutes: 196,
      vocabularySavedCount: 34,
      vocabularyLearnedCount: 22,
      lastActiveAt: isoAgo(0, 2),
      createdAt: isoAgo(42),
      recentConversations: [
        {
          id: "p-conv-1",
          title: "Full-Stack Developer Interview",
          status: "completed",
          messageCount: 14,
          updatedAt: isoAgo(0, 12),
        },
        {
          id: "p-conv-2",
          title: "International Meetings & Colleagues",
          status: "active",
          messageCount: 8,
          updatedAt: isoAgo(2),
        },
      ],
    },
    {
      id: "preview-user-2",
      email: "dawit.k@lingora.local",
      preferredName: "Dawit Kebede",
      role: "learner",
      status: "active",
      proficiencyLevel: "intermediate",
      explanationLanguageCode: "am",
      targetLanguageCode: "en",
      learningGoals: ["everyday_communication", "international_travel"],
      onboardingCompleted: true,
      transcriptRetentionDays: 90,
      sessionsCount: 11,
      completedSessionsCount: 9,
      messagesCount: 88,
      practiceMinutes: 112,
      vocabularySavedCount: 19,
      vocabularyLearnedCount: 11,
      lastActiveAt: isoAgo(0, 5),
      createdAt: isoAgo(28),
      recentConversations: [
        {
          id: "p-conv-3",
          title: "Ordering Food at a Restaurant",
          status: "completed",
          messageCount: 10,
          updatedAt: isoAgo(1),
        },
      ],
    },
    {
      id: "preview-user-3",
      email: "hana.m@lingora.local",
      preferredName: "Hana Mekonnen",
      role: "learner",
      status: "active",
      proficiencyLevel: "beginner",
      explanationLanguageCode: "am",
      targetLanguageCode: "en",
      learningGoals: ["university_academic", "scholarships"],
      onboardingCompleted: true,
      transcriptRetentionDays: 30,
      sessionsCount: 6,
      completedSessionsCount: 4,
      messagesCount: 46,
      practiceMinutes: 58,
      vocabularySavedCount: 12,
      vocabularyLearnedCount: 6,
      lastActiveAt: isoAgo(3),
      createdAt: isoAgo(19),
      recentConversations: [
        {
          id: "p-conv-4",
          title: "University & Scholarship Discussion",
          status: "active",
          messageCount: 6,
          updatedAt: isoAgo(3),
        },
      ],
    },
    {
      id: "preview-user-4",
      email: "yohannes.t@lingora.local",
      preferredName: "Yohannes Tadesse",
      role: "learner",
      status: "suspended",
      proficiencyLevel: "elementary",
      explanationLanguageCode: "en",
      targetLanguageCode: "en",
      learningGoals: ["everyday_communication"],
      onboardingCompleted: false,
      transcriptRetentionDays: 90,
      sessionsCount: 2,
      completedSessionsCount: 0,
      messagesCount: 9,
      practiceMinutes: 11,
      vocabularySavedCount: 3,
      vocabularyLearnedCount: 0,
      lastActiveAt: isoAgo(12),
      createdAt: isoAgo(25),
      recentConversations: [],
    },
  ];

  const activity = buildEmptyDailyActivity();
  const sampleMsgs = [28, 34, 22, 41, 49, 53, 58];
  const sampleSess = [4, 5, 3, 6, 7, 8, 9];
  activity.forEach((day, idx) => {
    day.messages = sampleMsgs[idx] ?? 0;
    day.sessions = sampleSess[idx] ?? 0;
  });

  const totalSessions = users.reduce((s, u) => s + u.sessionsCount, 0);
  const completedSessions = users.reduce(
    (s, u) => s + u.completedSessionsCount,
    0
  );
  const totalPracticeMinutes = users.reduce((s, u) => s + u.practiceMinutes, 0);

  return {
    users,
    stats: {
      totalUsers: users.length,
      activeUsers: users.filter((u) => u.status === "active").length,
      suspendedUsers: users.filter((u) => u.status === "suspended").length,
      adminCount: users.filter((u) => u.role === "admin").length,
      totalSessions,
      totalMessages: users.reduce((s, u) => s + u.messagesCount, 0),
      totalPracticeMinutes,
      totalVocabularySaved: users.reduce(
        (s, u) => s + u.vocabularySavedCount,
        0
      ),
      completionRate:
        totalSessions > 0
          ? Math.round((completedSessions / totalSessions) * 100)
          : 0,
      avgSessionMinutes:
        totalSessions > 0
          ? Number((totalPracticeMinutes / totalSessions).toFixed(1))
          : 0,
      trends: { users: 12.5, sessions: 18.2, completion: 2.1, avgTime: 9.3 },
      dailyActivity: activity,
      growthSeries: {
        "7D": [
          { label: "Mon", users: 2, sessions: 4, messages: 28 },
          { label: "Tue", users: 2, sessions: 5, messages: 34 },
          { label: "Wed", users: 3, sessions: 3, messages: 22 },
          { label: "Thu", users: 3, sessions: 6, messages: 41 },
          { label: "Fri", users: 4, sessions: 7, messages: 49 },
          { label: "Sat", users: 4, sessions: 8, messages: 53 },
          { label: "Sun", users: 4, sessions: 9, messages: 58 },
        ],
        "30D": [
          { label: "Day 1", users: 1, sessions: 2, messages: 14 },
          { label: "Day 5", users: 1, sessions: 4, messages: 26 },
          { label: "Day 9", users: 2, sessions: 3, messages: 21 },
          { label: "Day 13", users: 2, sessions: 6, messages: 39 },
          { label: "Day 17", users: 3, sessions: 5, messages: 33 },
          { label: "Day 21", users: 3, sessions: 8, messages: 52 },
          { label: "Day 25", users: 4, sessions: 7, messages: 48 },
          { label: "Today", users: 4, sessions: 9, messages: 58 },
        ],
        "90D": [
          { label: "W1", users: 1, sessions: 3, messages: 20 },
          { label: "W3", users: 1, sessions: 5, messages: 31 },
          { label: "W5", users: 2, sessions: 8, messages: 48 },
          { label: "W7", users: 2, sessions: 11, messages: 67 },
          { label: "W9", users: 3, sessions: 14, messages: 86 },
          { label: "W12", users: 4, sessions: 18, messages: 112 },
        ],
        "1Y": [
          { label: "Jan", users: 1, sessions: 2, messages: 12 },
          { label: "Mar", users: 1, sessions: 5, messages: 30 },
          { label: "May", users: 2, sessions: 9, messages: 55 },
          { label: "Jul", users: 2, sessions: 14, messages: 84 },
          { label: "Sep", users: 3, sessions: 22, messages: 132 },
          { label: "Nov", users: 4, sessions: 31, messages: 198 },
        ],
      },
      skillsBreakdown: [
        { label: "Full-Stack Development", count: 18, percent: 68, color: SKILL_COLORS[0]! },
        { label: "Frontend Development", count: 6, percent: 14, color: SKILL_COLORS[1]! },
        { label: "Backend Development", count: 4, percent: 10, color: SKILL_COLORS[2]! },
        { label: "Other", count: 3, percent: 8, color: SKILL_COLORS[3]! },
      ],
      recentActivity: [
        {
          id: "act-1",
          type: "session",
          text: "New practice session started",
          createdAt: isoAgo(0, 2),
        },
        {
          id: "act-2",
          type: "user",
          text: "New user registered: dawit.k@lingora.local",
          createdAt: isoAgo(0, 5),
        },
        {
          id: "act-3",
          type: "interview",
          text: "Interview completed: Full-Stack Developer",
          createdAt: isoAgo(0, 12),
        },
        {
          id: "act-4",
          type: "settings",
          text: "Settings updated by Admin",
          createdAt: isoAgo(0, 60),
        },
      ],
      recentSessions: [
        {
          id: "p-conv-1",
          title: "Full-Stack Developer Interview",
          userId: "preview-admin-1",
          userName: "Betelhem Tekle",
          userEmail: "betelhem@lingora.local",
          status: "completed",
          messageCount: 14,
          durationMinutes: 12,
          updatedAt: isoAgo(0, 12),
        },
        {
          id: "p-conv-2",
          title: "International Meetings & Colleagues",
          userId: "preview-admin-1",
          userName: "Betelhem Tekle",
          userEmail: "betelhem@lingora.local",
          status: "active",
          messageCount: 8,
          durationMinutes: 7,
          updatedAt: isoAgo(2),
        },
        {
          id: "p-conv-3",
          title: "Ordering Food at a Restaurant",
          userId: "preview-user-2",
          userName: "Dawit Kebede",
          userEmail: "dawit.k@lingora.local",
          status: "completed",
          messageCount: 10,
          durationMinutes: 6,
          updatedAt: isoAgo(1),
        },
        {
          id: "p-conv-4",
          title: "University & Scholarship Discussion",
          userId: "preview-user-3",
          userName: "Hana Mekonnen",
          userEmail: "hana.m@lingora.local",
          status: "active",
          messageCount: 6,
          durationMinutes: 5,
          updatedAt: isoAgo(3),
        },
      ],
    },
    previewMode: true,
    serviceRoleConfigured: false,
  };
}

export async function getAdminDashboardData(
  adminClient: SupabaseClient,
  adminEmails: string[]
): Promise<AdminDashboardData> {
  const [
    { data: authUsersData },
    { data: profiles },
    { data: prefs },
    { data: conversations },
    { data: vocabEntries },
    { data: dailyRows },
  ] = await Promise.all([
    adminClient.auth.admin.listUsers({ perPage: 200 }),
    adminClient.from("profiles").select("*"),
    adminClient.from("learning_preferences").select("*"),
    adminClient
      .from("conversations")
      .select(
        "id, user_id, title, status, message_count, duration_seconds, updated_at"
      )
      .order("updated_at", { ascending: false })
      .limit(1000),
    adminClient.from("user_vocabulary").select("user_id, status"),
    adminClient
      .from("daily_progress")
      .select("practice_date, messages_sent, sessions_completed")
      .order("practice_date", { ascending: false })
      .limit(500),
  ]);

  const adminEmailSet = new Set(adminEmails.map((e) => e.toLowerCase()));
  const profileMap = new Map<string, Record<string, unknown>>();
  for (const row of profiles ?? []) {
    profileMap.set(String(row.id), row);
  }

  const prefMap = new Map<string, Record<string, unknown>>();
  for (const row of prefs ?? []) {
    prefMap.set(String(row.user_id), row);
  }

  const convsByUser = new Map<string, Array<Record<string, unknown>>>();
  for (const conv of conversations ?? []) {
    const uid = String(conv.user_id);
    const list = convsByUser.get(uid) ?? [];
    list.push(conv);
    convsByUser.set(uid, list);
  }

  const vocabByUser = new Map<string, { saved: number; learned: number }>();
  for (const entry of vocabEntries ?? []) {
    const uid = String(entry.user_id);
    const cur = vocabByUser.get(uid) ?? { saved: 0, learned: 0 };
    cur.saved += 1;
    if (entry.status === "learned") cur.learned += 1;
    vocabByUser.set(uid, cur);
  }

  const users: AdminUserSummary[] = (authUsersData?.users ?? []).map((u) => {
    const profile = profileMap.get(u.id);
    const pref = prefMap.get(u.id);
    const userConvs = convsByUser.get(u.id) ?? [];
    const vocabStats = vocabByUser.get(u.id) ?? { saved: 0, learned: 0 };

    const metadataName =
      typeof u.user_metadata?.preferred_name === "string"
        ? u.user_metadata.preferred_name.trim()
        : "";
    const profileName =
      typeof profile?.preferred_name === "string"
        ? profile.preferred_name.trim()
        : "";
    const preferredName =
      profileName || metadataName || u.email?.split("@")[0] || "Learner";

    const bannedUntilRaw = (u as { banned_until?: string | null }).banned_until;
    const isSuspended = Boolean(
      bannedUntilRaw && new Date(bannedUntilRaw).getTime() > Date.now()
    );

    const roleFromMeta = u.app_metadata?.role;
    const isAdmin =
      (typeof roleFromMeta === "string" &&
        roleFromMeta.toLowerCase() === "admin") ||
      Boolean(u.email && adminEmailSet.has(u.email.toLowerCase()));

    const totalSeconds = userConvs.reduce(
      (sum, c) => sum + Number(c.duration_seconds ?? 0),
      0
    );
    const messagesCount = userConvs.reduce(
      (sum, c) => sum + Number(c.message_count ?? 0),
      0
    );
    const completedSessionsCount = userConvs.filter(
      (c) => c.status === "completed"
    ).length;

    const latestConvAt =
      userConvs.length > 0 ? String(userConvs[0]!.updated_at) : null;

    return {
      id: u.id,
      email: u.email ?? "",
      preferredName,
      role: isAdmin ? "admin" : "learner",
      status: isSuspended ? "suspended" : "active",
      proficiencyLevel:
        (pref?.proficiency_level as ProficiencyLevel) ?? "beginner",
      explanationLanguageCode: String(pref?.explanation_language_code ?? "en"),
      targetLanguageCode: String(pref?.target_language_code ?? "en"),
      learningGoals: Array.isArray(pref?.learning_goals)
        ? (pref.learning_goals as string[])
        : [],
      onboardingCompleted: Boolean(profile?.onboarding_completed),
      transcriptRetentionDays: Number(profile?.transcript_retention_days ?? 90),
      sessionsCount: userConvs.length,
      completedSessionsCount,
      messagesCount,
      practiceMinutes: Math.round(totalSeconds / 60),
      vocabularySavedCount: vocabStats.saved,
      vocabularyLearnedCount: vocabStats.learned,
      lastActiveAt: latestConvAt ?? u.last_sign_in_at ?? u.created_at,
      createdAt: u.created_at,
      recentConversations: userConvs.slice(0, 5).map((c) => ({
        id: String(c.id),
        title: String(c.title ?? "Conversation"),
        status: String(c.status ?? "active"),
        messageCount: Number(c.message_count ?? 0),
        updatedAt: String(c.updated_at),
      })),
    };
  });

  const userLookup = new Map(users.map((u) => [u.id, u]));

  const activity = buildEmptyDailyActivity();
  const activityByDate = new Map(activity.map((item) => [item.date, item]));
  for (const row of dailyRows ?? []) {
    const dateKey = String(row.practice_date ?? "").slice(0, 10);
    const bucket = activityByDate.get(dateKey);
    if (bucket) {
      bucket.messages += Number(row.messages_sent ?? 0);
      bucket.sessions += Number(row.sessions_completed ?? 0);
    }
  }

  const allConvs = (conversations ?? []).map((c) => ({
    id: String(c.id),
    userId: String(c.user_id),
    title: String(c.title ?? "Conversation"),
    status: String(c.status ?? "active"),
    messageCount: Number(c.message_count ?? 0),
    durationSeconds: Number(c.duration_seconds ?? 0),
    updatedAt: String(c.updated_at),
  }));

  const recentSessions: AdminSessionSummary[] = allConvs.slice(0, 25).map((c) => {
    const owner = userLookup.get(c.userId);
    return {
      id: c.id,
      title: c.title,
      userId: c.userId,
      userName: owner?.preferredName ?? "Learner",
      userEmail: owner?.email ?? "",
      status: c.status,
      messageCount: c.messageCount,
      durationMinutes: Math.max(1, Math.round(c.durationSeconds / 60)),
      updatedAt: c.updatedAt,
    };
  });

  const recentActivity: AdminActivityItem[] = [
    ...allConvs.slice(0, 6).map((c) => ({
      id: `conv-${c.id}`,
      type: (c.title.toLowerCase().includes("interview") &&
      c.status === "completed"
        ? "interview"
        : "session") as AdminActivityItem["type"],
      text:
        c.status === "completed"
          ? `Session completed: ${c.title}`
          : `New practice session: ${c.title}`,
      createdAt: c.updatedAt,
    })),
    ...users.slice(0, 6).map((u) => ({
      id: `usr-${u.id}`,
      type: "user" as const,
      text: `New user registered: ${u.email || u.preferredName}`,
      createdAt: u.createdAt,
    })),
  ]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 8);

  const totalSessions = users.reduce((s, u) => s + u.sessionsCount, 0);
  const completedSessions = users.reduce(
    (s, u) => s + u.completedSessionsCount,
    0
  );
  const totalPracticeMinutes = users.reduce((s, u) => s + u.practiceMinutes, 0);

  const nowMs = Date.now();
  const thirtyDaysAgo = nowMs - 30 * 86_400_000;
  const sixtyDaysAgo = nowMs - 60 * 86_400_000;
  const newUsers30 = users.filter(
    (u) => new Date(u.createdAt).getTime() >= thirtyDaysAgo
  ).length;
  const priorUsers30 = users.filter((u) => {
    const t = new Date(u.createdAt).getTime();
    return t >= sixtyDaysAgo && t < thirtyDaysAgo;
  }).length;
  const newSess30 = allConvs.filter(
    (c) => new Date(c.updatedAt).getTime() >= thirtyDaysAgo
  ).length;
  const priorSess30 = allConvs.filter((c) => {
    const t = new Date(c.updatedAt).getTime();
    return t >= sixtyDaysAgo && t < thirtyDaysAgo;
  }).length;

  const pctChange = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return Number((((current - previous) / previous) * 100).toFixed(1));
  };

  return {
    users,
    stats: {
      totalUsers: users.length,
      activeUsers: users.filter((u) => u.status === "active").length,
      suspendedUsers: users.filter((u) => u.status === "suspended").length,
      adminCount: users.filter((u) => u.role === "admin").length,
      totalSessions,
      totalMessages: users.reduce((s, u) => s + u.messagesCount, 0),
      totalPracticeMinutes,
      totalVocabularySaved: users.reduce(
        (s, u) => s + u.vocabularySavedCount,
        0
      ),
      completionRate:
        totalSessions > 0
          ? Math.round((completedSessions / totalSessions) * 100)
          : 0,
      avgSessionMinutes:
        totalSessions > 0
          ? Number((totalPracticeMinutes / totalSessions).toFixed(1))
          : 0,
      trends: {
        users: pctChange(newUsers30, priorUsers30),
        sessions: pctChange(newSess30, priorSess30),
        completion: 0,
        avgTime: 0,
      },
      dailyActivity: activity,
      growthSeries: buildGrowthSeriesFromData(
        users.map((u) => u.createdAt),
        allConvs.map((c) => ({
          updatedAt: c.updatedAt,
          messageCount: c.messageCount,
        }))
      ),
      skillsBreakdown: buildSkillsBreakdown(allConvs.map((c) => c.title)),
      recentActivity,
      recentSessions,
    },
    previewMode: false,
    serviceRoleConfigured: true,
  };
}
