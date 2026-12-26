import { createClient } from "npm:@supabase/supabase-js@2";

Deno.serve(async (req) => {
  const userClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const {
    data: { user },
  } = await userClient.auth.getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data } = await admin.from("notes").select("title").eq("user_id", user.id);
  return new Response(JSON.stringify(data), { headers: { "Content-Type": "application/json" } });
});
