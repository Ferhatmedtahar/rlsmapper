"use client";

import { supabase } from "../lib/user";

export function Panel() {
  return <button onClick={() => supabase.from("notes").select("*")}>Load</button>;
}
