import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import { confidenceCheckInSchema } from "@/lib/validation/schemas";
import type { ConfidenceCheckIn } from "@/types/domain";

export async function POST(request: Request) {
  try {
    const auth = await getAuthenticatedContext();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = confidenceCheckInSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid confidence check-in." },
        { status: 400 }
      );
    }

    const existingHistory = Array.isArray(auth.user.user_metadata?.confidence_history)
      ? (auth.user.user_metadata.confidence_history as ConfidenceCheckIn[])
      : [];

    const entry: ConfidenceCheckIn = {
      score: parsed.data.score,
      note: parsed.data.note?.trim() || undefined,
      recordedAt: new Date().toISOString(),
    };

    const updatedHistory = [entry, ...existingHistory].slice(0, 20);

    const { error } = await auth.supabase.auth.updateUser({
      data: {
        confidence_history: updatedHistory,
      },
    });

    if (error) {
      return NextResponse.json(
        { error: "Unable to save your confidence check-in." },
        { status: 500 }
      );
    }

    return NextResponse.json({ entry, history: updatedHistory }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unexpected error saving confidence check-in." },
      { status: 500 }
    );
  }
}
