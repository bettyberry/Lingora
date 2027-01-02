import { NextResponse } from "next/server";
import { generateTutorReplyWithFallback } from "@/lib/ai";
import { DEFAULT_PERSONAS, DEFAULT_SCENARIOS } from "@/lib/constants/catalog";
import {
  getConversationDetail,
  getProfileAndPreferences,
} from "@/lib/data/queries";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import { sendMessageSchema } from "@/lib/validation/schemas";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthenticatedContext();
    if (!auth) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    const { id: conversationId } = await context.params;
    const rate = checkRateLimit(`chat:msg:${auth.user.id}`, 25, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "You are sending messages very quickly. Take a short breath and try again in a moment." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = sendMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid message." },
        { status: 400 }
      );
    }

    const detail = await getConversationDetail(
      auth.supabase,
      auth.user.id,
      conversationId
    );
    if (!detail) {
      return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    }

    if (detail.conversation.status !== "active") {
      return NextResponse.json(
        { error: "This conversation has already ended. Start a new session to keep practising." },
        { status: 400 }
      );
    }

    const { data: userMessageRow, error: userMsgErr } = await auth.supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        user_id: auth.user.id,
        role: "user",
        content: parsed.data.content,
        modality: parsed.data.modality,
      })
      .select("*")
      .single();

    if (userMsgErr || !userMessageRow) {
      return NextResponse.json(
        { error: "Failed to save your message." },
        { status: 500 }
      );
    }

    const { profile, preferences } = await getProfileAndPreferences(
      auth.supabase,
      auth.user.id
    );

    const matchedScenario =
      detail.conversation.scenario ??
      DEFAULT_SCENARIOS.find((s) => s.title === detail.conversation.title) ??
      DEFAULT_SCENARIOS[0]!;

    const persona =
      detail.conversation.persona ??
      matchedScenario.persona ??
      DEFAULT_PERSONAS[0]!;

    const aiReply = await generateTutorReplyWithFallback({
      learnerName: profile?.preferredName || "friend",
      targetLanguageCode: detail.conversation.targetLanguageCode,
      explanationLanguageCode: detail.conversation.explanationLanguageCode,
      proficiencyLevel: detail.conversation.difficultyLevel,
      learningGoals: preferences?.learningGoals ?? ["everyday_communication"],
      learningStyle: preferences?.learningStyle ?? "gentle_conversation",
      scenarioSlug: matchedScenario.slug,
      scenarioTitle: detail.conversation.title,
      scenarioInstructions: matchedScenario.contextInstructions,
      personaName: persona.name,
      personaTone: persona.tone,
      history: detail.messages
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
      latestUserMessage: parsed.data.content,
      requestExplanation: parsed.data.requestExplanation,
    });

    const { data: assistantRow, error: assistantErr } = await auth.supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        user_id: auth.user.id,
        role: "assistant",
        content: aiReply.reply,
        gentle_correction: aiReply.gentleCorrection,
        explanation_note: aiReply.explanationNote,
        modality: "text",
      })
      .select("*")
      .single();

    if (assistantErr || !assistantRow) {
      return NextResponse.json(
        { error: "Saved your message, but could not save partner reply." },
        { status: 500 }
      );
    }

    const elapsedSeconds = Math.max(
      detail.conversation.durationSeconds,
      Math.round(
        (Date.now() - new Date(detail.conversation.startedAt).getTime()) / 1000
      )
    );

    const today = new Date().toISOString().slice(0, 10);
    const [, { data: existingDaily }] = await Promise.all([
      auth.supabase
        .from("conversations")
        .update({
          message_count: detail.messages.length + 2,
          duration_seconds: Math.min(elapsedSeconds, 14400),
          ai_provider_used: aiReply.providerId,
        })
        .eq("id", conversationId)
        .eq("user_id", auth.user.id),
      auth.supabase
        .from("daily_progress")
        .select("id, messages_sent")
        .eq("user_id", auth.user.id)
        .eq("practice_date", today)
        .maybeSingle(),
    ]);

    if (existingDaily) {
      await auth.supabase
        .from("daily_progress")
        .update({ messages_sent: Number(existingDaily.messages_sent ?? 0) + 1 })
        .eq("id", existingDaily.id);
    } else {
      await auth.supabase.from("daily_progress").insert({
        user_id: auth.user.id,
        practice_date: today,
        messages_sent: 1,
      });
    }

    return NextResponse.json({
      userMessage: {
        id: userMessageRow.id,
        role: "user",
        content: userMessageRow.content,
        gentleCorrection: null,
        explanationNote: null,
        modality: userMessageRow.modality,
        createdAt: userMessageRow.created_at,
      },
      assistantMessage: {
        id: assistantRow.id,
        role: "assistant",
        content: assistantRow.content,
        gentleCorrection: assistantRow.gentle_correction,
        explanationNote: assistantRow.explanation_note,
        modality: assistantRow.modality,
        createdAt: assistantRow.created_at,
      },
      suggestedVocab: aiReply.suggestedFollowUpVocab,
      interviewCoaching: aiReply.interviewCoaching ?? null,
      providerMeta: {
        providerId: aiReply.providerId,
        modelName: aiReply.modelName,
        usedFallback: aiReply.usedFallback,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process your message right now." },
      { status: 500 }
    );
  }
}
