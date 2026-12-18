import { NextResponse } from "next/server";
import { isServiceRoleConfigured } from "@/lib/env";
import {
  createServiceRoleSupabaseClient,
  getAuthenticatedContext,
} from "@/lib/supabase/server";
import { privacySettingsSchema } from "@/lib/validation/schemas";

export async function PATCH(request: Request) {
  try {
    const auth = await getAuthenticatedContext();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = privacySettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid settings." },
        { status: 400 }
      );
    }

    const profileUpdate: Record<string, unknown> = {
      transcript_retention_days: parsed.data.transcriptRetentionDays,
    };
    if (parsed.data.preferredName) {
      profileUpdate.preferred_name = parsed.data.preferredName;
    }

    const { error: profileErr } = await auth.supabase
      .from("profiles")
      .update(profileUpdate)
      .eq("id", auth.user.id);

    if (profileErr) {
      return NextResponse.json(
        { error: "Could not update privacy settings." },
        { status: 500 }
      );
    }

    if (
      parsed.data.explanationLanguageCode ||
      parsed.data.proficiencyLevel ||
      parsed.data.learningStyle ||
      parsed.data.learningGoals
    ) {
      const prefUpdate: Record<string, unknown> = {};
      if (parsed.data.explanationLanguageCode) {
        prefUpdate.explanation_language_code = parsed.data.explanationLanguageCode;
      }
      if (parsed.data.proficiencyLevel) {
        prefUpdate.proficiency_level = parsed.data.proficiencyLevel;
      }
      if (parsed.data.learningStyle) {
        prefUpdate.learning_style = parsed.data.learningStyle;
      }
      if (parsed.data.learningGoals) {
        prefUpdate.learning_goals = parsed.data.learningGoals;
      }

      await auth.supabase
        .from("learning_preferences")
        .update(prefUpdate)
        .eq("user_id", auth.user.id);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Unexpected error updating settings." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await getAuthenticatedContext();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope");

    if (scope === "history") {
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

      return NextResponse.json({ ok: true, scope: "history" });
    }

    // Delete user-owned records first (cascades from profiles too)
    await auth.supabase.from("conversations").delete().eq("user_id", auth.user.id);
    await auth.supabase.from("user_vocabulary").delete().eq("user_id", auth.user.id);
    await auth.supabase.from("daily_progress").delete().eq("user_id", auth.user.id);
    await auth.supabase.from("learning_preferences").delete().eq("user_id", auth.user.id);
    await auth.supabase.from("profiles").delete().eq("id", auth.user.id);

    if (isServiceRoleConfigured()) {
      const admin = createServiceRoleSupabaseClient();
      await admin.auth.admin.deleteUser(auth.user.id);
    }

    await auth.supabase.auth.signOut();

    return NextResponse.json({
      ok: true,
      authRecordDeleted: isServiceRoleConfigured(),
    });
  } catch {
    return NextResponse.json(
      { error: "Could not complete account deletion." },
      { status: 500 }
    );
  }
}
