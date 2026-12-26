import { admin } from "../../lib/admin";
import { supabase } from "../../lib/user";

export async function GET() {
  const { data } = await supabase.from("notes").select("*");
  return Response.json(data);
}
