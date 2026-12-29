import { z } from "zod";
import {
  interviewAssessmentSchema,
  interviewCoachingSchema,
} from "@/lib/ai/interview";
import { proficiencyLevelSchema } from "@/lib/validation/schemas";

export const tutorJsonSchema = z.object({
  reply: z.string().min(1),
  gentleCorrection: z.string().nullable().optional(),
  explanationNote: z.string().nullable().optional(),
  suggestedFollowUpVocab: z
    .array(
      z.object({
        term: z.string(),
        definition: z.string(),
        exampleSentence: z.string(),
        explanationNote: z.string().default(""),
      })
    )
    .optional()
    .default([]),
  interviewCoaching: interviewCoachingSchema.nullable().optional(),
});

export const feedbackJsonSchema = z.object({
  whatWentWell: z.array(z.string()).default([]),
  importantMistakes: z
    .array(
      z.object({
        original: z.string(),
        gentleNote: z.string(),
        explanation: z.string(),
      })
    )
    .default([]),
  betterExpressions: z
    .array(
      z.object({
        context: z.string(),
        naturalPhrase: z.string(),
        whyItHelps: z.string(),
      })
    )
    .default([]),
  newVocabulary: z
    .array(
      z.object({
        term: z.string(),
        definition: z.string(),
        exampleSentence: z.string(),
        explanationNote: z.string().default(""),
      })
    )
    .default([]),
  grammarSuggestions: z.array(z.string()).default([]),
  recommendedNextActivity: z
    .string()
    .default("Try a short follow-up conversation tomorrow."),
  encouragementSummary: z
    .string()
    .default("You showed real willingness to express yourself."),
  estimatedLevelSnapshot: proficiencyLevelSchema.optional(),
  interviewAssessment: interviewAssessmentSchema.nullable().optional(),
});
