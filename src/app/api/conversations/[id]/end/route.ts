import { NextResponse } from "next/server";
import { generateSessionFeedbackWithFallback } from "@/lib/ai";
import {
  getConversationDetail,
  getProfileAndPreferences,
} from "@/lib/data/queries";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import { endConversationSchema } from "@/lib/validation/schemas";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthenticatedContext();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: conversationId } = await context.params;
    const rawBody = await request.json().catch(() => ({}));
    const parsed = endConversationSchema.safeParse(rawBody);
    const clientDuration = parsed.success ? parsed.data.durationSeconds : undefined;

    const detail = await getConversationDetail(
      auth.supabase,
      auth.user.id,
      conversationId
    );

    if (!detail) {
      return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    }

    if (detail.assessment) {
      return NextResponse.json({ assessment: detail.assessment });
    }

    const { profile } = await getProfileAndPreferences(auth.supabase, auth.user.id);

    const computedDuration = Math.max(
      clientDuration ?? 0,
      detail.conversation.durationSeconds,
      Math.min(
        7200,
        Math.max(
          60,
          Math.round(
            (Date.now() - new Date(detail.conversation.startedAt).getTime()) / 1000
          )
        )
      )
    );

    const feedback = await generateSessionFeedbackWithFallback({
      learnerName: profile?.preferredName || "friend",
      targetLanguageCode: detail.conversation.targetLanguageCode,
      explanationLanguageCode: detail.conversation.explanationLanguageCode,
      proficiencyLevel: detail.conversation.difficultyLevel,
      scenarioSlug: detail.conversation.scenario?.slug,
      scenarioTitle: detail.conversation.title,
      history: detail.messages
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
    });

    await auth.supabase
      .from("conversations")
      .update({
        status: "completed",
        ended_at: new Date().toISOString(),
        duration_seconds: computedDuration,
      })
      .eq("id", conversationId)
      .eq("user_id", auth.user.id);

    const { data: savedAssessment, error: assessErr } = await auth.supabase
      .from("assessments")
      .upsert(
        {
          conversation_id: conversationId,
          user_id: auth.user.id,
          what_went_well: feedback.whatWentWell,
          important_mistakes: feedback.importantMistakes,
          better_expressions: feedback.betterExpressions,
          new_vocabulary: feedback.newVocabulary,
          grammar_suggestions: feedback.grammarSuggestions,
          recommended_next_activity: feedback.recommendedNextActivity,
          encouragement_summary: feedback.encouragementSummary,
          estimated_level_snapshot: feedback.estimatedLevelSnapshot,
        },
        { onConflict: "conversation_id" }
      )
      .select("*")
      .single();

    if (assessErr || !savedAssessment) {
      return NextResponse.json(
        { error: "Conversation ended, but reflection summary failed to save." },
        { status: 500 }
      );
    }

    const today = new Date().toISOString().slice(0, 10);
    const { data: existingDaily } = await auth.supabase
      .from("daily_progress")
      .select("id, sessions_completed, practice_seconds")
      .eq("user_id", auth.user.id)
      .eq("practice_date", today)
      .maybeSingle();

    if (existingDaily) {
      await auth.supabase
        .from("daily_progress")
        .update({
          sessions_completed: Number(existingDaily.sessions_completed ?? 0) + 1,
          practice_seconds:
            Number(existingDaily.practice_seconds ?? 0) + computedDuration,
        })
        .eq("id", existingDaily.id);
    } else {
      await auth.supabase.from("daily_progress").insert({
        user_id: auth.user.id,
        practice_date: today,
        sessions_completed: 1,
        practice_seconds: computedDuration,
      });
    }

    return NextResponse.json({
      assessment: {
        id: savedAssessment.id,
        conversationId: savedAssessment.conversation_id,
        userId: savedAssessment.user_id,
        whatWentWell: savedAssessment.what_went_well,
        importantMistakes: savedAssessment.important_mistakes,
        betterExpressions: savedAssessment.better_expressions,
        newVocabulary: savedAssessment.new_vocabulary,
        grammarSuggestions: savedAssessment.grammar_suggestions,
        recommendedNextActivity: savedAssessment.recommended_next_activity,
        encouragementSummary: savedAssessment.encouragement_summary,
        estimatedLevelSnapshot: savedAssessment.estimated_level_snapshot,
        createdAt: savedAssessment.created_at,
      },
      interviewAssessment: feedback.interviewAssessment ?? null,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to wrap up this conversation right now." },
      { status: 500 }
    );
  }
}
