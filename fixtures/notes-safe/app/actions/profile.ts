"use server";

import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function updateProfile(displayName: string) {
  const user = await requireUser();
  const admin = createAdminClient();
  await admin.from("profiles").update({ display_name: displayName }).eq("id", user.id);
}
