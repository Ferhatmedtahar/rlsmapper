import { supabase } from "./user";

export async function requireStaff() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("401");
  if (user.app_metadata.role !== "admin") throw new Error("403");
  return user;
}
