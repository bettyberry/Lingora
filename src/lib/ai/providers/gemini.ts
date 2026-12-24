import { z } from "zod";
import { extractJsonObject } from "@/lib/ai/providers/ollama";
import {
  buildFeedbackSystemPrompt,
  buildTutorSystemPrompt,
} from "@/lib/ai/prompts";
import type {
  AiConversationProvider,
  SessionFeedbackInput,
  SessionFeedbackOutput,
  TutorReplyInput,
  TutorReplyOutput,
} from "@/lib/ai/types";
import { proficiencyLevelSchema } from "@/lib/validation/schemas";

const tutorJsonSchema = z.object({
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
});

const feedbackJsonSchema = z.object({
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
});

interface GeminiContentPart {
  text?: string;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: GeminiContentPart[];
    };
  }>;
}

export class GeminiProvider implements AiConversationProvider {
  readonly id = "gemini";
  readonly displayName = "Google Gemini";
  readonly modelName: string;
  private readonly apiKey: string;

  constructor(options?: { apiKey?: string; modelName?: string }) {
    this.apiKey = (
      options?.apiKey ||
      process.env.GEMINI_API_KEY ||
      process.env.AI_API_KEY ||
      ""
    ).trim();
    this.modelName = (
      options?.modelName ||
      process.env.GEMINI_MODEL ||
      "gemini-3.5-flash-lite"
    ).trim();
  }

  private async generate(
    systemInstruction: string,
    contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }>
  ): Promise<string> {
    if (!this.apiKey) {
      throw new Error("GEMINI_API_KEY is not configured.");
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);

    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        this.modelName
      )}:generateContent`;

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": this.apiKey,
        },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents,
          generationConfig: {
            temperature: 0.7,
            responseMimeType: "application/json",
          },
        }),
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => "");
        throw new Error(
          `Gemini API returned status ${response.status}${
            errorText ? `: ${errorText.slice(0, 200)}` : ""
          }`
        );
      }

      const data = (await response.json()) as GeminiResponse;
      const text = data.candidates?.[0]?.content?.parts
        ?.map((part) => part.text ?? "")
        .join("")
        .trim();

      if (!text) {
        throw new Error("Gemini API returned an empty response.");
      }
      return text;
    } finally {
      clearTimeout(timer);
    }
  }

  async generateTutorReply(input: TutorReplyInput): Promise<TutorReplyOutput> {
    const rawTurns: Array<{
      role: "user" | "model";
      parts: Array<{ text: string }>;
    }> = [
      ...input.history.slice(-14).map((msg) => ({
        role: (msg.role === "assistant" ? "model" : "user") as "user" | "model",
        parts: [{ text: msg.content }],
      })),
      {
        role: "user",
        parts: [{ text: input.latestUserMessage }],
      },
    ];

    // Gemini API requires contents to start with a "user" turn and alternate roles.
    const contents: Array<{
      role: "user" | "model";
      parts: Array<{ text: string }>;
    }> = [];
    for (const turn of rawTurns) {
      if (contents.length === 0 && turn.role === "model") {
        contents.push({
          role: "user",
          parts: [{ text: "(Starting our conversation.)" }],
        });
      }
      const prev = contents[contents.length - 1];
      if (prev && prev.role === turn.role) {
        prev.parts[0]!.text = `${prev.parts[0]!.text}\n${turn.parts[0]!.text}`;
      } else {
        contents.push({
          role: turn.role,
          parts: [{ text: turn.parts[0]!.text }],
        });
      }
    }

    const raw = await this.generate(buildTutorSystemPrompt(input), contents);

    try {
      const parsed = tutorJsonSchema.parse(extractJsonObject(raw));
      return {
        reply: parsed.reply,
        gentleCorrection: parsed.gentleCorrection ?? null,
        explanationNote: parsed.explanationNote ?? null,
        suggestedFollowUpVocab: parsed.suggestedFollowUpVocab.slice(0, 2),
        providerId: this.id,
        modelName: this.modelName,
      };
    } catch {
      return {
        reply: raw.trim(),
        gentleCorrection: null,
        explanationNote: null,
        suggestedFollowUpVocab: [],
        providerId: this.id,
        modelName: this.modelName,
      };
    }
  }

  async generateSessionFeedback(
    input: SessionFeedbackInput
  ): Promise<SessionFeedbackOutput> {
    const transcript = input.history
      .map(
        (m) =>
          `${m.role === "user" ? input.learnerName : "Partner"}: ${m.content}`
      )
      .join("\n");

    const raw = await this.generate(buildFeedbackSystemPrompt(input), [
      { role: "user", parts: [{ text: `Transcript:\n${transcript}` }] },
    ]);

    const parsed = feedbackJsonSchema.parse(extractJsonObject(raw));
    return {
      ...parsed,
      estimatedLevelSnapshot:
        parsed.estimatedLevelSnapshot ?? input.proficiencyLevel,
      providerId: this.id,
    };
  }
}
