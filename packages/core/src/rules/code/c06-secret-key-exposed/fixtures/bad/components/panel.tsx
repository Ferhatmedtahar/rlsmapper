"use client";

import { admin } from "../lib/admin";

export function Panel() {
  return <button onClick={() => admin.from("notes").select("*")}>Load</button>;
}
