import { NextResponse } from "next/server";
import { DEFAULT_PERSONAS } from "@/lib/constants/catalog";
import {
  getProfileAndPreferences,
  getRecentConversations,
  getScenarioBySlug,
} from "@/lib/data/queries";
import { getAiProviderConfig } from "@/lib/env";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import { createConversationSchema } from "@/lib/validation/schemas";

export async function GET() {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const conversations = await getRecentConversations(auth.supabase, auth.user.id, 30);
  return NextResponse.json({ conversations });
}

export async function POST(request: Request) {
  try {
    const auth = await getAuthenticatedContext();
    if (!auth) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    const rate = checkRateLimit(`conv:create:${auth.user.id}`, 20, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many conversations started recently. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = createConversationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid scenario selection." },
        { status: 400 }
      );
    }

    const [scenario, { profile, preferences }, personaRes] = await Promise.all([
      getScenarioBySlug(auth.supabase, parsed.data.scenarioSlug),
      getProfileAndPreferences(auth.supabase, auth.user.id),
      parsed.data.personaSlug
        ? auth.supabase
            .from("ai_personas")
            .select("id")
            .eq("slug", parsed.data.personaSlug)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    if (!scenario) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }

    if (!profile) {
      const metadataName =
        typeof auth.user.user_metadata?.preferred_name === "string"
          ? auth.user.user_metadata.preferred_name.trim() || null
          : null;
      const { error: profileErr } = await auth.supabase
        .from("profiles")
        .upsert(
          { id: auth.user.id, preferred_name: metadataName },
          { onConflict: "id" }
        );
      if (profileErr) {
        console.error("[POST /api/conversations] profile upsert failed:", {
          code: profileErr.code,
          message: profileErr.message,
          details: profileErr.details,
        });
      }
    }

    const difficultyLevel =
      parsed.data.difficultyLevel ??
      preferences?.proficiencyLevel ??
      scenario.recommendedLevel;

    const explanationLanguageCode =
      parsed.data.explanationLanguageCode ??
      preferences?.explanationLanguageCode ??
      "en";

    const aiConfig = getAiProviderConfig();
    const isUuidScenario = /^[0-9a-f-]{36}$/i.test(scenario.id);

    let resolvedPersonaId: string | null = scenario.personaId ?? null;
    if (parsed.data.personaSlug) {
      if (personaRes.data?.id) {
        resolvedPersonaId = String(personaRes.data.id);
      } else {
        const localPersona = DEFAULT_PERSONAS.find(
          (p) => p.slug === parsed.data.personaSlug
        );
        if (localPersona) {
          resolvedPersonaId = localPersona.id;
        }
      }
    }

    const isUuidPersona = Boolean(
      resolvedPersonaId && /^[0-9a-f-]{36}$/i.test(resolvedPersonaId)
    );

    const { data: conversation, error: convErr } = await auth.supabase
      .from("conversations")
      .insert({
        user_id: auth.user.id,
        scenario_id: isUuidScenario ? scenario.id : null,
        persona_id: isUuidPersona ? resolvedPersonaId : null,
        target_language_code: scenario.targetLanguageCode,
        explanation_language_code: explanationLanguageCode,
        difficulty_level: difficultyLevel,
        title: scenario.title,
        status: "active",
        ai_provider_used: aiConfig.provider,
        message_count: 1,
      })
      .select("id")
      .single();

    if (convErr || !conversation) {
      console.error("[POST /api/conversations] conversation insert failed:", {
        code: convErr?.code,
        message: convErr?.message,
        details: convErr?.details,
        hint: convErr?.hint,
      });

      let friendlyMessage = "Unable to start a new conversation right now.";
      if (convErr?.code === "42P01") {
        friendlyMessage =
          "Database tables are missing. Run supabase/migrations/0001_lingora_schema.sql in Supabase.";
      } else if (convErr?.code === "23503") {
        friendlyMessage =
          "Required database data is missing (profile or languages catalog). Run supabase/migrations/0002_seed_catalog.sql in Supabase.";
      } else if (convErr?.code === "42501") {
        friendlyMessage =
          "Permission denied starting conversation. Please sign in again or check Supabase RLS policies.";
      } else if (convErr?.code === "42703") {
        friendlyMessage =
          "Database schema is out of date. Re-run supabase/migrations/0001_lingora_schema.sql.";
      } else if (convErr?.message) {
        friendlyMessage = `Unable to start a new conversation right now (${convErr.message}).`;
      }

      return NextResponse.json({ error: friendlyMessage }, { status: 500 });
    }

    const learnerGreeting = profile?.preferredName
      ? `${scenario.openingPrompt}`
      : scenario.openingPrompt;

    const { error: msgErr } = await auth.supabase.from("messages").insert({
      conversation_id: conversation.id,
      user_id: auth.user.id,
      role: "assistant",
      content: learnerGreeting,
      modality: "text",
    });

    if (msgErr) {
      return NextResponse.json(
        { error: "Conversation created, but opening prompt failed." },
        { status: 500 }
      );
    }

    return NextResponse.json({ conversationId: conversation.id }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unexpected error starting conversation." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    const auth = await getAuthenticatedContext();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { error } = await auth.supabase
      .from("conversations")
      .delete()
      .eq("user_id", auth.user.id);

    if (error) {
      return NextResponse.json(
        { error: "Could not clear conversation history." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Unexpected error clearing conversation history." },
      { status: 500 }
    );
  }
}
