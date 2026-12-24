import { getAiProviderConfig } from "@/lib/env";
import { DemoLocalProvider } from "@/lib/ai/providers/demo-local";
import { GeminiProvider } from "@/lib/ai/providers/gemini";
import { OllamaProvider } from "@/lib/ai/providers/ollama";
import { OpenAiCompatibleProvider } from "@/lib/ai/providers/openai-compatible";
import type {
  AiConversationProvider,
  AvatarCapabilityDescriptor,
  SessionFeedbackInput,
  SessionFeedbackOutput,
  TutorReplyInput,
  TutorReplyOutput,
  VoiceSpeechToTextProvider,
  VoiceTextToSpeechProvider,
} from "@/lib/ai/types";

export function getAiProvider(): AiConversationProvider {
  const config = getAiProviderConfig();

  if (config.provider === "gemini") {
    return new GeminiProvider({ modelName: config.model });
  }

  if (config.provider === "ollama") {
    return new OllamaProvider(undefined, config.model);
  }

  if (config.provider === "openai-compatible") {
    return new OpenAiCompatibleProvider({ modelName: config.model });
  }

  return new DemoLocalProvider();
}

/**
 * Generates a tutor reply using the configured AI provider.
 * If an external provider (e.g. Ollama daemon not running locally) fails,
 * falls back gracefully to the local guided coach while annotating the fallback.
 */
export async function generateTutorReplyWithFallback(
  input: TutorReplyInput
): Promise<TutorReplyOutput & { usedFallback: boolean }> {
  const primary = getAiProvider();

  if (primary.id === "demo-local") {
    const res = await primary.generateTutorReply(input);
    return { ...res, usedFallback: false };
  }

  try {
    const res = await primary.generateTutorReply(input);
    return { ...res, usedFallback: false };
  } catch (err) {
    console.warn(`[Lingora AI] Primary provider ${primary.id} unavailable, using guided fallback:`, err);
    const fallback = new DemoLocalProvider();
    const res = await fallback.generateTutorReply(input);
    return { ...res, usedFallback: true };
  }
}

export async function generateSessionFeedbackWithFallback(
  input: SessionFeedbackInput
): Promise<SessionFeedbackOutput & { usedFallback: boolean }> {
  const primary = getAiProvider();

  if (primary.id === "demo-local") {
    const res = await primary.generateSessionFeedback(input);
    return { ...res, usedFallback: false };
  }

  try {
    const res = await primary.generateSessionFeedback(input);
    return { ...res, usedFallback: false };
  } catch (err) {
    console.warn(`[Lingora AI] Feedback provider ${primary.id} unavailable, using guided fallback:`, err);
    const fallback = new DemoLocalProvider();
    const res = await fallback.generateSessionFeedback(input);
    return { ...res, usedFallback: true };
  }
}

/**
 * Future Phase 4 & Phase 5 capability descriptors (honestly disabled until wired).
 */
export const VOICE_STT_CAPABILITY: VoiceSpeechToTextProvider = {
  id: "whisper-unconfigured",
  isConfigured: false,
  async transcribeAudio() {
    throw new Error("Voice speech-to-text is planned for Phase 4 and is not active yet.");
  },
};

export const VOICE_TTS_CAPABILITY: VoiceTextToSpeechProvider = {
  id: "kokoro-tts-unconfigured",
  isConfigured: false,
  async synthesizeSpeech() {
    throw new Error("Voice text-to-speech is planned for Phase 4 and is not active yet.");
  },
};

export const AVATAR_CAPABILITY: AvatarCapabilityDescriptor = {
  isEnabled: false,
  supportedStates: ["idle", "listening", "speaking", "thinking"],
  supportsLipSync: false,
};
