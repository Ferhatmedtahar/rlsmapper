import { admin } from "../../lib/admin";
import { supabase } from "../../lib/user";

export async function POST() {
     const { data: { user } } = await supabase.auth.getUser();
if (!user) return new Response(null, { status: 401 });
     await supabase.rpc("reset_all_credits");
     return new Response(null, { status: 204 });
   }
