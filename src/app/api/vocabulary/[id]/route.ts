import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import { updateVocabularyStatusSchema } from "@/lib/validation/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthenticatedContext();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateVocabularyStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update." },
        { status: 400 }
      );
    }

    const { data: existing } = await auth.supabase
      .from("user_vocabulary")
      .select("id, status, review_count")
      .eq("id", id)
      .eq("user_id", auth.user.id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ error: "Vocabulary entry not found." }, { status: 404 });
    }

    const now = new Date().toISOString();
    const isNewlyLearned =
      parsed.data.status === "learned" && existing.status !== "learned";

    const updatePayload: Record<string, unknown> = {
      status: parsed.data.status,
      review_count: Number(existing.review_count ?? 0) + 1,
      last_reviewed_at: now,
    };

    if (parsed.data.personalNote !== undefined) {
      updatePayload.personal_note = parsed.data.personalNote;
    }

    if (parsed.data.status === "learned") {
      updatePayload.learned_at = now;
    } else {
      updatePayload.learned_at = null;
    }

    const { error } = await auth.supabase
      .from("user_vocabulary")
      .update(updatePayload)
      .eq("id", id)
      .eq("user_id", auth.user.id);

    if (error) {
      return NextResponse.json(
        { error: "Unable to update vocabulary status." },
        { status: 500 }
      );
    }

    if (isNewlyLearned) {
      const today = now.slice(0, 10);
      const { data: existingDaily } = await auth.supabase
        .from("daily_progress")
        .select("id, words_learned")
        .eq("user_id", auth.user.id)
        .eq("practice_date", today)
        .maybeSingle();

      if (existingDaily) {
        await auth.supabase
          .from("daily_progress")
          .update({ words_learned: Number(existingDaily.words_learned ?? 0) + 1 })
          .eq("id", existingDaily.id);
      } else {
        await auth.supabase.from("daily_progress").insert({
          user_id: auth.user.id,
          practice_date: today,
          words_learned: 1,
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Unexpected error updating vocabulary." },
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

  const { id } = await context.params;
  const { error } = await auth.supabase
    .from("user_vocabulary")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.user.id);

  if (error) {
    return NextResponse.json(
      { error: "Could not remove this vocabulary item." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
