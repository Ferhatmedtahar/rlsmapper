"use client";

import { createAdminClient } from "@/lib/supabase/admin";

export function AdminPanel() {
  const load = async () => {
    const { data } = await createAdminClient().from("audit_log").select("*");
    console.log(data);
  };
  return <button onClick={load}>Load audit log</button>;
}
