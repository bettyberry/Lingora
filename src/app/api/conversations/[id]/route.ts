import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/supabase/server";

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
