import { admin } from "../../lib/admin";
import { supabase } from "../../lib/user";

export async function GET() {
  const { data } = await admin.from("notes").select("*");
  return Response.json(data);
}
