import { NextResponse } from "next/server";
import { isAdminUser } from "@/lib/auth/admin";
import { isServiceRoleConfigured, isSupabaseConfigured } from "@/lib/env";
import {
  createServiceRoleSupabaseClient,
  getAuthenticatedContext,
} from "@/lib/supabase/server";
import { adminUserActionSchema } from "@/lib/validation/schemas";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: targetUserId } = await context.params;
    const rawBody = await request.json();
    const parsed = adminUserActionSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid admin action." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        ok: true,
        previewMode: true,
        action: parsed.data.action,
      });
    }

    const auth = await getAuthenticatedContext();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isAdminUser(auth.user)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (!UUID_REGEX.test(targetUserId)) {
      return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
    }
    if (!isServiceRoleConfigured()) {
      return NextResponse.json(
        { error: "SUPABASE_SERVICE_ROLE_KEY is required for admin actions." },
        { status: 503 }
      );
    }

    const adminClient = createServiceRoleSupabaseClient();
    const payload = parsed.data;

    if (payload.action === "suspend") {
      if (targetUserId === auth.user.id) {
        return NextResponse.json(
          { error: "You cannot suspend your own active admin account." },
          { status: 400 }
        );
      }
      const { error } = await adminClient.auth.admin.updateUserById(
        targetUserId,
        { ban_duration: "876000h" }
      );
      if (error) {
        return NextResponse.json(
          { error: error.message || "Could not suspend user." },
          { status: 500 }
        );
      }
      return NextResponse.json({ ok: true, status: "suspended" });
    }

    if (payload.action === "unsuspend") {
      const { error } = await adminClient.auth.admin.updateUserById(
        targetUserId,
        { ban_duration: "none" }
      );
      if (error) {
        return NextResponse.json(
          { error: error.message || "Could not restore user." },
          { status: 500 }
        );
      }
      return NextResponse.json({ ok: true, status: "active" });
    }

    if (payload.action === "set_role") {
      if (targetUserId === auth.user.id && payload.role !== "admin") {
        return NextResponse.json(
          { error: "You cannot remove your own admin role." },
          { status: 400 }
        );
      }
      const { data: targetUserData, error: fetchErr } =
        await adminClient.auth.admin.getUserById(targetUserId);
      if (fetchErr || !targetUserData.user) {
        return NextResponse.json({ error: "User not found." }, { status: 404 });
      }
      const existingAppMeta = targetUserData.user.app_metadata ?? {};
      const { error } = await adminClient.auth.admin.updateUserById(
        targetUserId,
        {
          app_metadata: {
            ...existingAppMeta,
            role: payload.role,
          },
        }
      );
      if (error) {
        return NextResponse.json(
          { error: error.message || "Could not update role." },
          { status: 500 }
        );
      }
      return NextResponse.json({ ok: true, role: payload.role });
    }

    if (payload.action === "update_level") {
      const { error } = await adminClient
        .from("learning_preferences")
        .update({ proficiency_level: payload.proficiencyLevel })
        .eq("user_id", targetUserId);
      if (error) {
        return NextResponse.json(
          { error: "Could not update learner level." },
          { status: 500 }
        );
      }
      return NextResponse.json({
        ok: true,
        proficiencyLevel: payload.proficiencyLevel,
      });
    }

    if (payload.action === "clear_history") {
      const { error } = await adminClient
        .from("conversations")
        .delete()
        .eq("user_id", targetUserId);
      if (error) {
        return NextResponse.json(
          { error: "Could not clear user conversations." },
          { status: 500 }
        );
      }
      return NextResponse.json({ ok: true, cleared: true });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: "Unexpected error performing admin action." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: targetUserId } = await context.params;

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, previewMode: true });
    }

    const auth = await getAuthenticatedContext();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isAdminUser(auth.user)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (!UUID_REGEX.test(targetUserId)) {
      return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
    }
    if (targetUserId === auth.user.id) {
      return NextResponse.json(
        { error: "You cannot delete your own active admin account." },
        { status: 400 }
      );
    }
    if (!isServiceRoleConfigured()) {
      return NextResponse.json(
        { error: "SUPABASE_SERVICE_ROLE_KEY is required to delete users." },
        { status: 503 }
      );
    }

    const adminClient = createServiceRoleSupabaseClient();
    await adminClient.from("conversations").delete().eq("user_id", targetUserId);
    await adminClient.from("user_vocabulary").delete().eq("user_id", targetUserId);
    await adminClient.from("daily_progress").delete().eq("user_id", targetUserId);
    await adminClient
      .from("learning_preferences")
      .delete()
      .eq("user_id", targetUserId);
    await adminClient.from("profiles").delete().eq("id", targetUserId);

    const { error } = await adminClient.auth.admin.deleteUser(targetUserId);
    if (error) {
      return NextResponse.json(
        { error: error.message || "Could not delete auth user." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, deletedId: targetUserId });
  } catch {
    return NextResponse.json(
      { error: "Unexpected error deleting user." },
      { status: 500 }
    );
  }
}
