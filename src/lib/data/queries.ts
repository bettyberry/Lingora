import type { SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import { DEFAULT_PERSONAS, DEFAULT_SCENARIOS } from "@/lib/constants/catalog";
import type {
  AiPersona,
  Assessment,
  BetterExpression,
  Conversation,
  DailyProgress,
  LearningGoal,
  LearningPreferences,
  LearningStyle,
  Message,
  MistakeFeedback,
  ProficiencyLevel,
  Scenario,
  SuggestedVocabularyItem,
  UserProfile,
  UserVocabularyEntry,
  VocabularyStatus,
} from "@/types/domain";

function mapProfile(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id),
    preferredName: (row.preferred_name as string | null) ?? null,
    onboardingCompleted: Boolean(row.onboarding_completed),
    transcriptRetentionDays: Number(row.transcript_retention_days ?? 90) as 7 | 30 | 90 | 365,
    aiDisclosureAcceptedAt: (row.ai_disclosure_accepted_at as string | null) ?? null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapPreferences(row: Record<string, unknown>): LearningPreferences {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    explanationLanguageCode: String(row.explanation_language_code ?? "en"),
    targetLanguageCode: String(row.target_language_code ?? "en"),
    proficiencyLevel: (row.proficiency_level as ProficiencyLevel) ?? "beginner",
    estimatedLevel: (row.estimated_level as ProficiencyLevel) ?? "beginner",
    learningGoals: ((row.learning_goals as string[]) ?? []) as LearningGoal[],
    learningStyle: (row.learning_style as LearningStyle) ?? "gentle_conversation",
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapPersona(row: Record<string, unknown>): AiPersona {
  const slug = String(row.slug ?? "");
  const fallback = DEFAULT_PERSONAS.find((p) => p.slug === slug);
  const name = String(row.name ?? fallback?.name ?? "Selam");
  const inferredGender: "girl" | "boy" =
    fallback?.gender ??
    (name.toLowerCase().includes("daniel") || name.toLowerCase().includes("noah")
      ? "boy"
      : "girl");

  return {
    id: String(row.id),
    slug,
    name,
    gender: inferredGender,
    avatarUrl:
      fallback?.avatarUrl ??
      (inferredGender === "boy"
        ? "/images/avatars/daniel.jpg"
        : "/images/avatars/selam.jpg"),
    roleTitle: String(row.role_title ?? fallback?.roleTitle ?? ""),
    tone: String(row.tone ?? fallback?.tone ?? ""),
    bio: String(row.bio ?? fallback?.bio ?? ""),
    systemPromptTemplate: String(
      row.system_prompt_template ?? fallback?.systemPromptTemplate ?? ""
    ),
  };
}

function mapScenario(row: Record<string, unknown>): Scenario {
  const personaRaw = row.ai_personas as Record<string, unknown> | null | undefined;
  const slug = String(row.slug ?? "");
  const catalogFallback = DEFAULT_SCENARIOS.find((s) => s.slug === slug);
  return {
    id: String(row.id),
    slug,
    title: String(row.title),
    description: String(row.description),
    category: (row.category as Scenario["category"]) ?? "everyday",
    targetLanguageCode: String(row.target_language_code ?? "en"),
    recommendedLevel: (row.recommended_level as ProficiencyLevel) ?? "beginner",
    personaId: (row.persona_id as string | null) ?? null,
    persona: personaRaw ? mapPersona(personaRaw) : null,
    openingPrompt: String(row.opening_prompt),
    suggestedStarters: (row.suggested_starters as string[]) ?? [],
    learningObjectives: catalogFallback?.learningObjectives ?? [],
    contextInstructions: String(row.context_instructions ?? ""),
    estimatedMinutes: Number(row.estimated_minutes ?? 10),
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapConversation(row: Record<string, unknown>): Conversation {
  const scenarioRaw = row.scenarios as Record<string, unknown> | null | undefined;
  const personaRaw = row.ai_personas as Record<string, unknown> | null | undefined;
  return {
    id: String(row.id),
    userId: String(row.user_id),
    scenarioId: (row.scenario_id as string | null) ?? null,
    personaId: (row.persona_id as string | null) ?? null,
    targetLanguageCode: String(row.target_language_code ?? "en"),
    explanationLanguageCode: String(row.explanation_language_code ?? "en"),
    difficultyLevel: (row.difficulty_level as ProficiencyLevel) ?? "beginner",
    title: String(row.title),
    status: (row.status as Conversation["status"]) ?? "active",
    durationSeconds: Number(row.duration_seconds ?? 0),
    messageCount: Number(row.message_count ?? 0),
    aiProviderUsed: (row.ai_provider_used as string | null) ?? null,
    startedAt: String(row.started_at),
    endedAt: (row.ended_at as string | null) ?? null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    scenario: scenarioRaw ? mapScenario(scenarioRaw) : null,
    persona: personaRaw ? mapPersona(personaRaw) : null,
  };
}

function mapMessage(row: Record<string, unknown>): Message {
  return {
    id: String(row.id),
    conversationId: String(row.conversation_id),
    userId: String(row.user_id),
    role: (row.role as Message["role"]) ?? "assistant",
    content: String(row.content),
    explanationNote: (row.explanation_note as string | null) ?? null,
    gentleCorrection: (row.gentle_correction as string | null) ?? null,
    modality: (row.modality as Message["modality"]) ?? "text",
    audioUrl: (row.audio_url as string | null) ?? null,
    createdAt: String(row.created_at),
  };
}

function mapAssessment(row: Record<string, unknown>): Assessment {
  return {
    id: String(row.id),
    conversationId: String(row.conversation_id),
    userId: String(row.user_id),
    whatWentWell: (row.what_went_well as string[]) ?? [],
    importantMistakes: (row.important_mistakes as MistakeFeedback[]) ?? [],
    betterExpressions: (row.better_expressions as BetterExpression[]) ?? [],
    newVocabulary: (row.new_vocabulary as SuggestedVocabularyItem[]) ?? [],
    grammarSuggestions: (row.grammar_suggestions as string[]) ?? [],
    recommendedNextActivity: String(row.recommended_next_activity ?? ""),
    encouragementSummary: String(row.encouragement_summary ?? ""),
    estimatedLevelSnapshot: (row.estimated_level_snapshot as ProficiencyLevel | null) ?? null,
    createdAt: String(row.created_at),
  };
}

export function resolveUserDisplayName({
  profileName,
  metadataName,
  email,
  fallback = "friend",
}: {
  profileName?: string | null;
  metadataName?: unknown;
  email?: string | null;
  fallback?: string;
}): string {
  const fromProfile = profileName?.trim();
  if (fromProfile) return fromProfile;

  const fromMeta = typeof metadataName === "string" ? metadataName.trim() : "";
  if (fromMeta) return fromMeta;

  const fromEmail = email?.split("@")[0]?.trim();
  if (fromEmail) return fromEmail;

  return fallback;
}

export const getProfileAndPreferences = cache(
  async (
    supabase: SupabaseClient,
    userId: string
  ): Promise<{ profile: UserProfile | null; preferences: LearningPreferences | null }> => {
    const [{ data: profileData }, { data: prefData }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase
        .from("learning_preferences")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle(),
    ]);

    return {
      profile: profileData ? mapProfile(profileData) : null,
      preferences: prefData ? mapPreferences(prefData) : null,
    };
  }
);

const SCENARIOS_CACHE_TTL_MS = 5 * 60 * 1000;
const scenariosCache = new Map<string, { expiresAt: number; data: Scenario[] }>();
const scenariosInFlight = new Map<string, Promise<Scenario[]>>();

const SCENARIO_LIST_SELECT =
  "id, slug, title, description, category, target_language_code, recommended_level, persona_id, opening_prompt, suggested_starters, estimated_minutes, sort_order";
const PERSONA_LIST_SELECT = "id, slug, name, role_title, tone, bio";

export async function getScenariosCatalog(
  supabase: SupabaseClient,
  targetLanguageCode = "en"
): Promise<Scenario[]> {
  const now = Date.now();
  const cached = scenariosCache.get(targetLanguageCode);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const pending = scenariosInFlight.get(targetLanguageCode);
  if (pending) {
    return pending;
  }

  const request = (async (): Promise<Scenario[]> => {
    try {
      const { data, error } = await supabase
        .from("scenarios")
        .select(`*, ai_personas(${PERSONA_LIST_SELECT})`)
        .eq("is_active", true)
        .eq("target_language_code", targetLanguageCode)
        .order("sort_order", { ascending: true });

      if (error || !data || data.length === 0) {
        return [...DEFAULT_SCENARIOS];
      }

      const mapped = data.map((row) => mapScenario(row));
      scenariosCache.set(targetLanguageCode, {
        expiresAt: Date.now() + SCENARIOS_CACHE_TTL_MS,
        data: mapped,
      });
      return mapped;
    } finally {
      scenariosInFlight.delete(targetLanguageCode);
    }
  })();

  scenariosInFlight.set(targetLanguageCode, request);
  return request;
}

export async function getScenarioBySlug(
  supabase: SupabaseClient,
  slug: string
): Promise<Scenario | null> {
  const cached = scenariosCache.get("en");
  if (cached && cached.expiresAt > Date.now()) {
    const hit = cached.data.find((s) => s.slug === slug);
    if (hit) return hit;
  }

  const { data } = await supabase
    .from("scenarios")
    .select("*, ai_personas(*)")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (data) {
    return mapScenario(data);
  }

  return DEFAULT_SCENARIOS.find((s) => s.slug === slug) ?? null;
}

export const getRecentConversations = cache(
  async (
    supabase: SupabaseClient,
    userId: string,
    limit = 10
  ): Promise<Conversation[]> => {
    const { data, error } = await supabase
      .from("conversations")
      .select(
        `*, scenarios(${SCENARIO_LIST_SELECT}), ai_personas(${PERSONA_LIST_SELECT})`
      )
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(limit);

    if (error || !data) {
      return [];
    }

    return data.map((row) => mapConversation(row));
  }
);

export async function getConversationDetail(
  supabase: SupabaseClient,
  userId: string,
  conversationId: string
): Promise<{
  conversation: Conversation;
  messages: Message[];
  assessment: Assessment | null;
} | null> {
  const { data: convData, error: convErr } = await supabase
    .from("conversations")
    .select("*, scenarios(*, ai_personas(*)), ai_personas(*)")
    .eq("id", conversationId)
    .eq("user_id", userId)
    .maybeSingle();

  if (convErr || !convData) {
    return null;
  }

  const [{ data: msgData }, { data: assessData }] = await Promise.all([
    supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .eq("user_id", userId)
      .order("created_at", { ascending: true }),
    supabase
      .from("assessments")
      .select("*")
      .eq("conversation_id", conversationId)
      .eq("user_id", userId)
      .maybeSingle(),
  ]);

  const conversation = mapConversation(convData);
  if (!conversation.persona && conversation.scenario?.personaId) {
    conversation.persona =
      DEFAULT_PERSONAS.find((p) => p.id === conversation.scenario?.personaId) ?? null;
  }

  return {
    conversation,
    messages: (msgData ?? []).map((m) => mapMessage(m)),
    assessment: assessData ? mapAssessment(assessData) : null,
  };
}

export async function getUserVocabularyEntries(
  supabase: SupabaseClient,
  userId: string
): Promise<UserVocabularyEntry[]> {
  const { data, error } = await supabase
    .from("user_vocabulary")
    .select("*, vocabulary(*)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error || !data) {
    return [];
  }

  return data
    .filter((row) => Boolean(row.vocabulary))
    .map((row) => {
      const vocab = row.vocabulary as Record<string, unknown>;
      return {
        id: String(row.id),
        userId: String(row.user_id),
        vocabularyId: String(row.vocabulary_id),
        sourceConversationId: (row.source_conversation_id as string | null) ?? null,
        status: (row.status as VocabularyStatus) ?? "saved",
        personalNote: (row.personal_note as string | null) ?? null,
        reviewCount: Number(row.review_count ?? 0),
        lastReviewedAt: (row.last_reviewed_at as string | null) ?? null,
        learnedAt: (row.learned_at as string | null) ?? null,
        createdAt: String(row.created_at),
        updatedAt: String(row.updated_at),
        vocabulary: {
          id: String(vocab.id),
          languageCode: String(vocab.language_code),
          term: String(vocab.term),
          partOfSpeech: (vocab.part_of_speech as string | null) ?? null,
          definition: String(vocab.definition),
          exampleSentence: String(vocab.example_sentence),
          explanationLanguageCode: (vocab.explanation_language_code as string | null) ?? null,
          explanationTranslation: (vocab.explanation_translation as string | null) ?? null,
          createdAt: String(vocab.created_at),
        },
      };
    });
}

export const getProgressSummary = cache(
  async (
    supabase: SupabaseClient,
    userId: string
  ): Promise<{
    totalSessions: number;
    completedSessions: number;
    totalPracticeMinutes: number;
    vocabularySavedCount: number;
    vocabularyLearnedCount: number;
    recentDailyProgress: DailyProgress[];
  }> => {
    const [
      { data: conversations },
      { count: vocabularySavedCount },
      { count: vocabularyLearnedCount },
      { data: dailyRows },
    ] = await Promise.all([
      supabase
        .from("conversations")
        .select("status, duration_seconds")
        .eq("user_id", userId),
      supabase
        .from("user_vocabulary")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId),
      supabase
        .from("user_vocabulary")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("status", "learned"),
      supabase
        .from("daily_progress")
        .select("*")
        .eq("user_id", userId)
        .order("practice_date", { ascending: false })
        .limit(14),
    ]);

    const convList = conversations ?? [];
    const totalSessions = convList.length;
    const completedSessions = convList.filter(
      (c) => c.status === "completed"
    ).length;
    const totalSeconds = convList.reduce(
      (sum, c) => sum + Number(c.duration_seconds ?? 0),
      0
    );

    const recentDailyProgress: DailyProgress[] = (dailyRows ?? []).map((row) => ({
      id: String(row.id),
      userId: String(row.user_id),
      practiceDate: String(row.practice_date),
      sessionsCompleted: Number(row.sessions_completed ?? 0),
      practiceSeconds: Number(row.practice_seconds ?? 0),
      messagesSent: Number(row.messages_sent ?? 0),
      wordsSaved: Number(row.words_saved ?? 0),
      wordsLearned: Number(row.words_learned ?? 0),
    }));

    return {
      totalSessions,
      completedSessions,
      totalPracticeMinutes: Math.round(totalSeconds / 60),
      vocabularySavedCount: vocabularySavedCount ?? 0,
      vocabularyLearnedCount: vocabularyLearnedCount ?? 0,
      recentDailyProgress,
    };
  }
);
