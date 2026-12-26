import { admin } from "../../lib/admin";
import { supabase } from "../../lib/user";

export async function GET() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return new Response(null, { status: 401 });
  const { data } = await admin.from("notes").select("*").eq("user_id", session.user.id);
  return Response.json(data);
}
