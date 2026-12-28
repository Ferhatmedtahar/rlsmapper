import { describe, expect, it } from "vitest";
import { isAdminPath } from "./role-check.js";

describe("isAdminPath", () => {
  it("finds admin folders, route groups and prefixed names", () => {
    expect(isAdminPath("app/api/admin/stats/route.ts", ["admin"])).toBe(true);
    expect(isAdminPath("app/(admin)/actions.ts", ["admin"])).toBe(true);
    expect(isAdminPath("modules/admin-panel/actions.ts", ["admin"])).toBe(true);
    expect(isAdminPath("app/api/notes/route.ts", ["admin"])).toBe(false);
    expect(isAdminPath("app/api/administration/route.ts", ["admin"])).toBe(false);
  });
  it("uses the names from the config", () => {
    expect(isAdminPath("app/api/supervisor/route.ts", ["admin"])).toBe(false);
    expect(isAdminPath("app/api/supervisor/route.ts", ["admin", "supervisor"])).toBe(true);
  });
});
