import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const cutoff = new Date(Date.now() - 30 * 86_400_000).toISOString();
  await createAdminClient().from("audit_log").delete().lt("created_at", cutoff);
  return new Response(null, { status: 204 });
}
