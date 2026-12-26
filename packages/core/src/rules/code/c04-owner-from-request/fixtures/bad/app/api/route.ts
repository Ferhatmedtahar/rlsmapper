import { admin } from "../../lib/admin";
import { supabase } from "../../lib/user";

export async function POST(request: Request) {
     const { data: { user } } = await supabase.auth.getUser();
if (!user) return new Response(null, { status: 401 });
     const body = await request.json();
     await admin.from("notes").insert({ title: body.title, user_id: body.userId });
     return new Response(null, { status: 201 });
   }
