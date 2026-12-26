import { admin } from "../../lib/admin";
import { supabase } from "../../lib/user";

export async function GET() {
     const { data: { user } } = await supabase.auth.getUser();
if (!user) return new Response(null, { status: 401 });
     const { data } = await admin.from("notes").select("*").eq("user_id", user.id);
     return Response.json(data);
   }
