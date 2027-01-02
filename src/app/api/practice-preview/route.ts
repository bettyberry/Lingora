import { NextResponse } from "next/server";
import {
  generateSessionFeedbackWithFallback,
  generateTutorReplyWithFallback,
} from "@/lib/ai";
import { DEFAULT_PERSONAS, DEFAULT_SCENARIOS } from "@/lib/constants/catalog";
import { isSupabaseConfigured } from "@/lib/env";
import { proficiencyLevelSchema } from "@/lib/validation/schemas";
import { z } from "zod";

const previewActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("reply"),
    scenarioSlug: z.string(),
    personaSlug: z.string().optional(),
    difficultyLevel: proficiencyLevelSchema,
    explanationLanguageCode: z.enum(["am", "en"]),
    history: z.array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      })
    ),
    latestUserMessage: z.string().min(1).max(2000),
    requestExplanation: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("end"),
    scenarioSlug: z.string(),
    difficultyLevel: proficiencyLevelSchema,
    explanationLanguageCode: z.enum(["am", "en"]),
    history: z.array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      })
    ),
  }),
]);

export async function POST(request: Request) {
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Preview endpoint is disabled when Supabase is connected." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = previewActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid preview payload." }, { status: 400 });
    }

    const scenario =
      DEFAULT_SCENARIOS.find((s) => s.slug === parsed.data.scenarioSlug) ??
      DEFAULT_SCENARIOS[0]!;

    if (parsed.data.action === "reply") {
      const { personaSlug } = parsed.data;
      const persona =
        DEFAULT_PERSONAS.find((p) => p.slug === personaSlug) ??
        scenario.persona ??
        DEFAULT_PERSONAS[0]!;

      const aiReply = await generateTutorReplyWithFallback({
        learnerName: "Alex",
        targetLanguageCode: "en",
        explanationLanguageCode: parsed.data.explanationLanguageCode,
        proficiencyLevel: parsed.data.difficultyLevel,
        learningGoals: ["everyday_communication"],
        learningStyle: "gentle_conversation",
        scenarioSlug: scenario.slug,
        scenarioTitle: scenario.title,
        scenarioInstructions: scenario.contextInstructions,
        personaName: persona.name,
        personaTone: persona.tone,
        history: parsed.data.history,
        latestUserMessage: parsed.data.latestUserMessage,
        requestExplanation: parsed.data.requestExplanation,
      });

      const now = new Date().toISOString();
      return NextResponse.json({
        userMessage: {
          id: `preview-user-${Date.now()}`,
          role: "user",
          content: parsed.data.latestUserMessage,
          gentleCorrection: null,
          explanationNote: null,
          createdAt: now,
        },
        assistantMessage: {
          id: `preview-ai-${Date.now() + 1}`,
          role: "assistant",
          content: aiReply.reply,
          gentleCorrection: aiReply.gentleCorrection,
          explanationNote: aiReply.explanationNote,
          createdAt: now,
        },
        suggestedVocab: aiReply.suggestedFollowUpVocab,
        interviewCoaching: aiReply.interviewCoaching ?? null,
      });
    }

    const feedback = await generateSessionFeedbackWithFallback({
      learnerName: "Alex",
      targetLanguageCode: "en",
      explanationLanguageCode: parsed.data.explanationLanguageCode,
      proficiencyLevel: parsed.data.difficultyLevel,
      scenarioSlug: scenario.slug,
      scenarioTitle: scenario.title,
      history: parsed.data.history,
    });

    return NextResponse.json({
      assessment: {
        id: `preview-assess-${Date.now()}`,
        conversationId: `preview-${scenario.slug}`,
        userId: "preview-user",
        whatWentWell: feedback.whatWentWell,
        importantMistakes: feedback.importantMistakes,
        betterExpressions: feedback.betterExpressions,
        newVocabulary: feedback.newVocabulary,
        grammarSuggestions: feedback.grammarSuggestions,
        recommendedNextActivity: feedback.recommendedNextActivity,
        encouragementSummary: feedback.encouragementSummary,
        estimatedLevelSnapshot: feedback.estimatedLevelSnapshot,
        createdAt: new Date().toISOString(),
      },
      interviewAssessment: feedback.interviewAssessment ?? null,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process preview conversation." },
      { status: 500 }
    );
  }
}
