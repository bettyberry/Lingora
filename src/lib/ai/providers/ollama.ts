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

export function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch?.[1]?.trim() ?? trimmed;
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
  }
  return JSON.parse(candidate);
}

export class OllamaProvider implements AiConversationProvider {
  readonly id = "ollama";
  readonly displayName = "Ollama (Local LLM)";
  readonly modelName: string;
  private readonly baseUrl: string;

  constructor(baseUrl?: string, modelName?: string) {
    this.baseUrl = (baseUrl || process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434").replace(/\/$/, "");
    this.modelName = modelName || process.env.OLLAMA_MODEL || "llama3.2";
  }

  private async chat(messages: Array<{ role: string; content: string }>): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          model: this.modelName,
          stream: false,
          format: "json",
          messages,
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama returned status ${response.status}`);
      }

      const data = (await response.json()) as {
        message?: { content?: string };
      };
      const content = data.message?.content;
      if (!content) {
        throw new Error("Ollama returned an empty response.");
      }
      return content;
    } finally {
      clearTimeout(timer);
    }
  }

  async generateTutorReply(input: TutorReplyInput): Promise<TutorReplyOutput> {
    const raw = await this.chat([
      { role: "system", content: buildTutorSystemPrompt(input) },
      ...input.history.slice(-12),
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
