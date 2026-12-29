import { NextResponse } from "next/server";
import { DEFAULT_PERSONAS } from "@/lib/constants/catalog";
import { getConversationDetail } from "@/lib/data/queries";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import { updateConversationSchema } from "@/lib/validation/schemas";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: conversationId } = await context.params;
  const detail = await getConversationDetail(
    auth.supabase,
    auth.user.id,
    conversationId
  );

  if (!detail) {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }

  return NextResponse.json(detail);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthenticatedContext();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: conversationId } = await context.params;
    const body = await request.json();
    const parsed = updateConversationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid conversation update." },
        { status: 400 }
      );
    }

    const updatePayload: Record<string, unknown> = {};
    if (parsed.data.difficultyLevel) {
      updatePayload.difficulty_level = parsed.data.difficultyLevel;
    }

    if (parsed.data.personaSlug) {
      const { data: dbPersona } = await auth.supabase
        .from("ai_personas")
        .select("id")
        .eq("slug", parsed.data.personaSlug)
        .maybeSingle();

      if (dbPersona?.id) {
        updatePayload.persona_id = dbPersona.id;
      } else {
        const local = DEFAULT_PERSONAS.find((p) => p.slug === parsed.data.personaSlug);
        if (!local) {
          return NextResponse.json({ error: "Tutor personality not found." }, { status: 404 });
        }
      }
    }

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json({ ok: true });
    }

    const { error } = await auth.supabase
      .from("conversations")
      .update(updatePayload)
      .eq("id", conversationId)
      .eq("user_id", auth.user.id)
      .eq("status", "active");

    if (error) {
      return NextResponse.json(
        { error: "Unable to update conversation settings." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Unexpected error updating conversation." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: conversationId } = await context.params;
  const { error } = await auth.supabase
    .from("conversations")
    .delete()
    .eq("id", conversationId)
    .eq("user_id", auth.user.id);

  if (error) {
    return NextResponse.json(
      { error: "Could not delete this conversation." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
