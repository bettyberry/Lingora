import { NextResponse } from "next/server";
import { getUserVocabularyEntries } from "@/lib/data/queries";
import { ensureUserProfile, getAuthenticatedContext } from "@/lib/supabase/server";
import { saveVocabularySchema } from "@/lib/validation/schemas";

export async function GET() {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const entries = await getUserVocabularyEntries(auth.supabase, auth.user.id);
  return NextResponse.json({ entries });
}

export async function POST(request: Request) {
  try {
    const auth = await getAuthenticatedContext();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = saveVocabularySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid vocabulary item." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const normalizedTerm = input.term.trim();

    await ensureUserProfile(
      auth.supabase,
      auth.user.id,
      typeof auth.user.user_metadata?.preferred_name === "string"
        ? auth.user.user_metadata.preferred_name
        : null
    );

    let vocabularyId: string | null = null;
    const { data: existingVocab } = await auth.supabase
      .from("vocabulary")
      .select("id")
      .eq("language_code", input.languageCode)
      .ilike("term", normalizedTerm)
      .limit(1)
      .maybeSingle();

    if (existingVocab?.id) {
      vocabularyId = existingVocab.id;
    } else {
      const { data: insertedVocab, error: vocabErr } = await auth.supabase
        .from("vocabulary")
        .insert({
          language_code: input.languageCode,
          term: normalizedTerm,
          part_of_speech: input.partOfSpeech ?? null,
          definition: input.definition,
          example_sentence: input.exampleSentence,
          explanation_language_code: input.explanationLanguageCode ?? null,
          explanation_translation: input.explanationTranslation ?? null,
          created_by: auth.user.id,
        })
        .select("id")
        .single();

      if (vocabErr || !insertedVocab) {
        return NextResponse.json(
          { error: "Unable to save this word right now." },
          { status: 500 }
        );
      }
      vocabularyId = insertedVocab.id;
    }

    const { data: userVocab, error: userVocabErr } = await auth.supabase
      .from("user_vocabulary")
      .upsert(
        {
          user_id: auth.user.id,
          vocabulary_id: vocabularyId,
          source_conversation_id: input.sourceConversationId ?? null,
          personal_note: input.personalNote ?? null,
        },
        { onConflict: "user_id,vocabulary_id" }
      )
      .select("id, status")
      .single();

    if (userVocabErr || !userVocab) {
      return NextResponse.json(
        { error: "Could not add this word to your vocabulary list." },
        { status: 500 }
      );
    }

    const today = new Date().toISOString().slice(0, 10);
    const { data: existingDaily } = await auth.supabase
      .from("daily_progress")
      .select("id, words_saved")
      .eq("user_id", auth.user.id)
      .eq("practice_date", today)
      .maybeSingle();

    if (existingDaily) {
      await auth.supabase
        .from("daily_progress")
        .update({ words_saved: Number(existingDaily.words_saved ?? 0) + 1 })
        .eq("id", existingDaily.id);
    } else {
      await auth.supabase.from("daily_progress").insert({
        user_id: auth.user.id,
        practice_date: today,
        words_saved: 1,
      });
    }

    return NextResponse.json({ id: userVocab.id, status: userVocab.status }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unexpected error saving vocabulary." },
      { status: 500 }
    );
  }
}
