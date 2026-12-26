import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { isBlocking } from "../findings/gate.js";
import { scan } from "./scan.js";

const fixtures = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../fixtures");

describe("sample apps", () => {
  it("flags every planted hole in notes-leaky", async () => {
    const result = await scan(path.join(fixtures, "notes-leaky"));
    const got = result.findings.filter((f) => f.severity !== "info").map((f) => `${f.rule} ${f.location?.file ?? ""}`);
    expect(got.sort()).toEqual(
      [
        "C02 app/actions/profile.ts",
        "C02 app/api/notes/[id]/route.ts",
        "C03 app/api/notes/[id]/route.ts",
        "C04 app/actions/profile.ts",
        "C05 app/api/notes/route.ts",
        "C06 .env.local",
        "C06 components/admin-panel.tsx",
        "C08 supabase/functions/send-digest/index.ts",
        "S01 supabase/migrations",
        "S03 supabase/migrations",
        "S05 supabase/migrations",
        "S10 supabase/migrations",
      ].sort(),
    );
  });

  it("finds nothing above info in notes-safe", async () => {
    const result = await scan(path.join(fixtures, "notes-safe"));
    expect(result.findings.filter((f) => f.severity !== "info")).toEqual([]);
    expect(result.findings.some((f) => isBlocking(f))).toBe(false);
  });

  it("maps every endpoint in notes-safe", async () => {
    const result = await scan(path.join(fixtures, "notes-safe"));
    expect(result.endpoints.map((e) => e.label).sort()).toEqual(
      [
        "GET app/api/cron/cleanup/route.ts",
        "GET app/api/notes/[id]/route.ts",
        "PATCH app/api/notes/[id]/route.ts",
        "POST app/api/notes/route.ts",
        "POST app/api/stripe/route.ts",
        "edge function send-digest",
        "server action updateProfile (app/actions/profile.ts)",
      ].sort(),
    );
  });
});
