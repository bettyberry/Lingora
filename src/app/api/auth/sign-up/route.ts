import { NextResponse } from "next/server";
import { isServiceRoleConfigured, isSupabaseConfigured } from "@/lib/env";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/server";
import { signUpSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Supabase is not configured yet." },
        { status: 503 }
      );
    }

    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rate = checkRateLimit(`auth:signup:${clientIp}`, 12, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many sign-up attempts. Please wait a moment and try again." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = signUpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid sign-up details." },
        { status: 400 }
      );
    }

    if (!isServiceRoleConfigured()) {
      return NextResponse.json({ ok: false, mode: "client-signup" }, { status: 200 });
    }

    const admin = createServiceRoleSupabaseClient();
    const { preferredName, email, password } = parsed.data;

    const { data: created, error: createError } =
      await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          preferred_name: preferredName,
        },
      });

    if (createError || !created.user) {
      const msg = createError?.message ?? "Unable to create account.";
      const isDuplicate =
        msg.toLowerCase().includes("already") ||
        msg.toLowerCase().includes("registered");
      return NextResponse.json(
        {
          error: isDuplicate
            ? "An account with this email already exists. Please log in instead."
            : msg,
        },
        { status: isDuplicate ? 409 : 400 }
      );
    }

    const now = new Date().toISOString();
    await admin.from("profiles").upsert(
      {
        id: created.user.id,
        preferred_name: preferredName,
        onboarding_completed: true,
        ai_disclosure_accepted_at: now,
      },
      { onConflict: "id" }
    );

    // Seed default learning preferences if languages catalog exists
    await admin.from("learning_preferences").upsert(
      {
        user_id: created.user.id,
        explanation_language_code: "am",
        target_language_code: "en",
        proficiency_level: "beginner",
        estimated_level: "beginner",
        learning_goals: ["everyday_communication"],
        learning_style: "gentle_conversation",
      },
      { onConflict: "user_id" }
    );

    return NextResponse.json({ ok: true, mode: "admin-confirmed" }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unexpected error creating your account." },
      { status: 500 }
    );
  }
}
