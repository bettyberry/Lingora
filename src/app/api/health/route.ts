import { NextResponse } from "next/server";
import { AVATAR_CAPABILITY, VOICE_STT_CAPABILITY, VOICE_TTS_CAPABILITY } from "@/lib/ai";
import { getAiProviderConfig, isSupabaseConfigured } from "@/lib/env";

export async function GET() {
  const ai = getAiProviderConfig();

  return NextResponse.json({
    status: "ok",
    app: "Lingora",
    supabaseConfigured: isSupabaseConfigured(),
    ai: {
      provider: ai.provider,
      label: ai.label,
      model: ai.model,
      isExternalCloud: ai.isExternalCloud,
    },
    capabilities: {
      textConversation: true,
      voiceStt: VOICE_STT_CAPABILITY.isConfigured,
      voiceTts: VOICE_TTS_CAPABILITY.isConfigured,
      avatar: AVATAR_CAPABILITY.isEnabled,
    },
  });
}
