import { redirect } from "next/navigation";
import { createUserClient } from "@/lib/supabase/server";

export async function requireUser() {
  const supabase = await createUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return user;
}
