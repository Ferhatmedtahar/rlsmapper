import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CONFIG_FILE, loadConfig } from "./config.js";

function withConfig(content: string, fn: (root: string) => void) {
  const root = mkdtempSync(path.join(tmpdir(), "rlsmapper-cfg-"));
  try {
    writeFileSync(path.join(root, CONFIG_FILE), content);
    fn(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

describe("loadConfig", () => {
  it("qualifies table names and keeps guards", () => {
    withConfig(JSON.stringify({ guards: ["requireUser"], publicTables: ["posts"], ownerColumns: { notes: "author_id" } }), (root) => {
      const { config } = loadConfig(root);
      expect(config.guards).toEqual(["requireUser"]);
      expect(config.publicTables).toEqual(["public.posts"]);
      expect(config.ownerColumns).toEqual({ "public.notes": "author_id" });
    });
  });
  it("defaults the admin role to admin and lets you change it", () => {
    withConfig(JSON.stringify({}), (root) => {
      expect(loadConfig(root).config.adminRoles).toEqual(["admin"]);
    });
    withConfig(JSON.stringify({ adminRoles: ["supervisor", "organizer"], roleGuards: ["requireStaff"] }), (root) => {
      const { config } = loadConfig(root);
      expect(config.adminRoles).toEqual(["supervisor", "organizer"]);
      expect(config.roleGuards).toEqual(["requireStaff"]);
    });
  });
  it("warns about unknown settings", () => {
    withConfig(JSON.stringify({ gaurds: [] }), (root) => {
      expect(loadConfig(root).warnings[0]).toMatch(/gaurds/);
    });
  });
  it("rejects wrong types", () => {
    withConfig(JSON.stringify({ guards: "requireUser" }), (root) => {
      expect(() => loadConfig(root)).toThrow(/list of strings/);
    });
  });
});
