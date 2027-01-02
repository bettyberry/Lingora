import { extractJsonObject } from "@/lib/ai/providers/ollama";
import {
  buildFeedbackSystemPrompt,
  buildTutorSystemPrompt,
} from "@/lib/ai/prompts";
import { feedbackJsonSchema, tutorJsonSchema } from "@/lib/ai/schemas";
import type {
  AiConversationProvider,
  SessionFeedbackInput,
  SessionFeedbackOutput,
  TutorReplyInput,
  TutorReplyOutput,
} from "@/lib/ai/types";

export class OpenAiCompatibleProvider implements AiConversationProvider {
  readonly id = "openai-compatible";
  readonly displayName = "Cloud AI Adapter";
  readonly modelName: string;
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(options?: { baseUrl?: string; apiKey?: string; modelName?: string }) {
    this.baseUrl = (
      options?.baseUrl ||
      process.env.AI_API_BASE_URL ||
      "https://api.openai.com/v1"
    ).replace(/\/$/, "");
    this.apiKey = options?.apiKey || process.env.AI_API_KEY || "";
    this.modelName = options?.modelName || process.env.AI_MODEL || "gpt-4o-mini";
  }

  private async chat(messages: Array<{ role: string; content: string }>): Promise<string> {
    if (!this.apiKey) {
      throw new Error("AI_API_KEY is not configured.");
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: this.modelName,
          temperature: 0.7,
          response_format: { type: "json_object" },
          messages,
        }),
      });

      if (!response.ok) {
        throw new Error(`AI provider returned status ${response.status}`);
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = data.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error("AI provider returned an empty choice.");
      }
      return content;
    } finally {
      clearTimeout(timer);
    }
  }

  async generateTutorReply(input: TutorReplyInput): Promise<TutorReplyOutput> {
    const raw = await this.chat([
      { role: "system", content: buildTutorSystemPrompt(input) },
      ...input.history.slice(-14),
      { role: "user", content: input.latestUserMessage },
    ]);

    try {
      const parsed = tutorJsonSchema.parse(extractJsonObject(raw));
      return {
        reply: parsed.reply,
        gentleCorrection: parsed.gentleCorrection ?? null,
        explanationNote: parsed.explanationNote ?? null,
        suggestedFollowUpVocab: parsed.suggestedFollowUpVocab.slice(0, 2),
        interviewCoaching: parsed.interviewCoaching ?? null,
        providerId: this.id,
        modelName: this.modelName,
      };
    } catch {
      return {
        reply: raw.trim(),
        gentleCorrection: null,
        explanationNote: null,
        suggestedFollowUpVocab: [],
        interviewCoaching: null,
        providerId: this.id,
        modelName: this.modelName,
      };
    }
  }

  async generateSessionFeedback(
    input: SessionFeedbackInput
  ): Promise<SessionFeedbackOutput> {
    const transcript = input.history
      .map((m) => `${m.role === "user" ? input.learnerName : "Partner"}: ${m.content}`)
      .join("\n");

    const raw = await this.chat([
      { role: "system", content: buildFeedbackSystemPrompt(input) },
      { role: "user", content: `Transcript:\n${transcript}` },
    ]);

    const parsed = feedbackJsonSchema.parse(extractJsonObject(raw));
    return {
      ...parsed,
      estimatedLevelSnapshot: parsed.estimatedLevelSnapshot ?? input.proficiencyLevel,
      interviewAssessment: parsed.interviewAssessment ?? null,
      providerId: this.id,
    };
  }
}
