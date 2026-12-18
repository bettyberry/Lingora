import { notFound, redirect } from "next/navigation";
import { ConversationWorkspace } from "@/components/practice/conversation-workspace";
import { DEFAULT_PERSONAS, DEFAULT_SCENARIOS } from "@/lib/constants/catalog";
import { getConversationDetail } from "@/lib/data/queries";
import { getAuthenticatedContext } from "@/lib/supabase/server";

export default async function ConversationSessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    redirect("/auth/sign-in");
  }

  const { id } = await params;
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
      partnerName={partner.name}
      partnerRole={partner.roleTitle}
    />
  );
}
