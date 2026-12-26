"use server";

import { createAdminClient } from "@/lib/supabase/admin";

export async function updateProfile(userId: string, displayName: string) {
  const admin = createAdminClient();
  await admin.from("profiles").update({ display_name: displayName }).eq("id", userId);
}
