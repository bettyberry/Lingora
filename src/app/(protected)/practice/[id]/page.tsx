import { notFound, redirect } from "next/navigation";
import { ConversationWorkspace } from "@/components/practice/conversation-workspace";
import { DEFAULT_PERSONAS, DEFAULT_SCENARIOS } from "@/lib/constants/catalog";
import { getConversationDetail } from "@/lib/data/queries";
import { isSupabaseConfigured } from "@/lib/env";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import type { ConversationMode, ProficiencyLevel } from "@/types/domain";

function normalizeMode(raw?: string): ConversationMode {
  if (raw === "voice" || raw === "video" || raw === "text") {
    return raw;
  }
  return "text";
}

export default async function ConversationSessionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    level?: string;
    exp?: string;
    persona?: string;
    mode?: string;
  }>;
}) {
  const { id } = await params;
  const resolvedQuery = await searchParams;
  const initialMode = normalizeMode(resolvedQuery.mode);

  if (!isSupabaseConfigured()) {
    const slug = id.startsWith("preview-") ? id.slice("preview-".length) : id;
    const scenario =
      DEFAULT_SCENARIOS.find((s) => s.slug === slug) ?? DEFAULT_SCENARIOS[0]!;
    const persona =
      DEFAULT_PERSONAS.find((p) => p.slug === resolvedQuery.persona) ??
      scenario.persona ??
      DEFAULT_PERSONAS[0]!;
    const now = new Date().toISOString();
    const difficultyLevel =
      (resolvedQuery.level as ProficiencyLevel | undefined) ??
      scenario.recommendedLevel;
    const explanationLanguageCode = resolvedQuery.exp === "en" ? "en" : "am";

    return (
      <ConversationWorkspace
        initialConversation={{
          id: `preview-${scenario.slug}`,
          userId: "preview-user",
          scenarioId: scenario.id,
          personaId: persona.id,
          targetLanguageCode: scenario.targetLanguageCode,
          explanationLanguageCode,
          difficultyLevel,
          title: scenario.title,
          status: "active",
          durationSeconds: 0,
          messageCount: 1,
          aiProviderUsed: "demo-local",
          startedAt: now,
          endedAt: null,
          createdAt: now,
          updatedAt: now,
          scenario,
          persona,
        }}
        initialMessages={[
          {
            id: "preview-opening",
            conversationId: `preview-${scenario.slug}`,
            userId: "preview-user",
            role: "assistant",
            content: scenario.openingPrompt,
            explanationNote: null,
            gentleCorrection: null,
            modality: "text",
            audioUrl: null,
            createdAt: now,
          },
        ]}
        initialAssessment={null}
        suggestedStarters={scenario.suggestedStarters}
        learningObjectives={scenario.learningObjectives ?? []}
        scenarioSlug={scenario.slug}
        partnerName={persona.name}
        partnerRole={persona.roleTitle}
        partnerSlug={persona.slug}
        partnerGender={persona.gender}
        partnerAvatarUrl={persona.avatarUrl}
        initialMode={initialMode}
        previewMode
      />
    );
  }

  const auth = await getAuthenticatedContext();
  if (!auth) {
    redirect("/auth/sign-in");
  }

  const detail = await getConversationDetail(auth.supabase, auth.user.id, id);

  if (!detail) {
    notFound();
  }

  const fallbackScenario =
    detail.conversation.scenario ??
    DEFAULT_SCENARIOS.find((s) => s.title === detail.conversation.title) ??
    DEFAULT_SCENARIOS[0]!;

  const partner =
    detail.conversation.persona ??
    fallbackScenario.persona ??
    DEFAULT_PERSONAS[0]!;

  return (
    <ConversationWorkspace
      initialConversation={detail.conversation}
      initialMessages={detail.messages}
      initialAssessment={detail.assessment}
      suggestedStarters={fallbackScenario.suggestedStarters}
      learningObjectives={fallbackScenario.learningObjectives ?? []}
      scenarioSlug={fallbackScenario.slug}
      partnerName={partner.name}
      partnerRole={partner.roleTitle}
      partnerSlug={partner.slug}
      partnerGender={partner.gender}
      partnerAvatarUrl={partner.avatarUrl}
      initialMode={initialMode}
    />
  );
}
