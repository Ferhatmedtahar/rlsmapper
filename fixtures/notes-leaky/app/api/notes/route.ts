import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createUserClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createUserClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { title } = await request.json();
  const admin = createAdminClient();
  const { data } = await admin.from("notes").insert({ title, user_id: session.user.id }).select();
  return NextResponse.json(data);
}
