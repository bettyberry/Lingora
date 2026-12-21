import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import { onboardingSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  try {
    const auth = await getAuthenticatedContext();
    if (!auth) {
      return NextResponse.json({ error: "Please sign in to save your profile." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = onboardingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid onboarding input." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const now = new Date().toISOString();

    const { error: profileError } = await auth.supabase
      .from("profiles")
      .upsert(
        {
          id: auth.user.id,
          preferred_name: input.preferredName,
          onboarding_completed: true,
          ai_disclosure_accepted_at: now,
        },
        { onConflict: "id" }
      );

    if (profileError) {
      return NextResponse.json(
        { error: "Could not save your profile details." },
        { status: 500 }
      );
    }

    const { error: prefError } = await auth.supabase
      .from("learning_preferences")
      .upsert(
        {
          user_id: auth.user.id,
          explanation_language_code: input.explanationLanguageCode,
          target_language_code: input.targetLanguageCode,
          proficiency_level: input.proficiencyLevel,
          estimated_level: input.proficiencyLevel,
          learning_goals: input.learningGoals,
          learning_style: input.learningStyle,
        },
        { onConflict: "user_id" }
      );

    if (prefError) {
      const hint = prefError.message?.includes("foreign key")
        ? " Run supabase/migrations/0002_seed_catalog.sql in your Supabase SQL Editor first."
        : "";
      return NextResponse.json(
        { error: `Could not save your learning preferences.${hint}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Unexpected error saving onboarding." },
      { status: 500 }
    );
  }
}
