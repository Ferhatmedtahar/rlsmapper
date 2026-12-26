import { admin } from "../../lib/admin";
import { supabase } from "../../lib/user";

export async function DELETE(request: Request) {
     const { data: { user } } = await supabase.auth.getUser();
if (!user) return new Response(null, { status: 401 });
     const { id } = await request.json();
     await admin.from("notes").delete().eq("id", id).eq("user_id", user.id);
     return new Response(null, { status: 204 });
   }
