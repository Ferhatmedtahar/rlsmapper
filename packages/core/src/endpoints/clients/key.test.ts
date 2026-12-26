import { describe, expect, it } from "vitest";
import { isSecretKeyLiteral, jwtRole } from "./key.js";

const jwt = (role: string) => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.sig`;

describe("secret key literals", () => {
  it("recognises new-format secret keys", () => {
    expect(isSecretKeyLiteral("sb_secret_abc123")).toBe(true);
    expect(isSecretKeyLiteral("sb_publishable_abc123")).toBe(false);
  });
  it("recognises legacy service_role JWTs by their role claim", () => {
    expect(jwtRole(jwt("service_role"))).toBe("service_role");
    expect(isSecretKeyLiteral(jwt("service_role"))).toBe(true);
    expect(isSecretKeyLiteral(jwt("anon"))).toBe(false);
  });
});
