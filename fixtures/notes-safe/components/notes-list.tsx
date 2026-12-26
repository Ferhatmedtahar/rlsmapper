"use client";

import { createBrowserClient } from "@supabase/ssr";

export function NotesList() {
  const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
  const load = async () => {
    const { data } = await supabase.from("notes").select("*");
    console.log(data);
  };
  return <button onClick={load}>Load notes</button>;
}
