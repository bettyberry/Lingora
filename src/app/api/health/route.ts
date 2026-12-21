import { NextResponse } from "next/server";
import { AVATAR_CAPABILITY, VOICE_STT_CAPABILITY, VOICE_TTS_CAPABILITY } from "@/lib/ai";
import { getAiProviderConfig, isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  const ai = getAiProviderConfig();
  const supabaseConfigured = isSupabaseConfigured();

  let databaseSchemaReady = false;
  let seededLanguagesCount = 0;
  let seededScenariosCount = 0;
  let databaseError: string | null = null;

  if (supabaseConfigured) {
    try {
      const supabase = await createServerSupabaseClient();
      const [{ count: langCount, error: langErr }, { count: scenCount, error: scenErr }] =
        await Promise.all([
          supabase.from("languages").select("*", { count: "exact", head: true }),
          supabase.from("scenarios").select("*", { count: "exact", head: true }),
        ]);

      if (langErr || scenErr) {
        databaseError = langErr?.message ?? scenErr?.message ?? "Database schema not ready";
      } else {
        seededLanguagesCount = langCount ?? 0;
        seededScenariosCount = scenCount ?? 0;
        databaseSchemaReady = seededLanguagesCount > 0 && seededScenariosCount > 0;
      }
    } catch (err) {
      databaseError = err instanceof Error ? err.message : "Database connection failed";
    }
  }

  return NextResponse.json({
    status: "ok",
    app: "Lingora",
    supabaseConfigured,
    databaseSchemaReady,
    seededLanguagesCount,
    seededScenariosCount,
    databaseError,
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
