import { admin } from "../../lib/admin";
import { supabase } from "../../lib/user";

export async function POST() {
  await supabase.rpc("reset_all_credits");
  return new Response(null, { status: 204 });
}
