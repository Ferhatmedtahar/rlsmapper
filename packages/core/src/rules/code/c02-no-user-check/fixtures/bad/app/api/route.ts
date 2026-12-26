import { admin } from "../../lib/admin";
import { supabase } from "../../lib/user";

export async function DELETE(request: Request) {
  const { id } = await request.json();
  await admin.from("notes").delete().eq("id", id);
  return new Response(null, { status: 204 });
}
