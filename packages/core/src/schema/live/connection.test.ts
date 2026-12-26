import { describe, expect, it } from "vitest";
import { buildClientConfig, LiveDbError } from "./connection.js";
import { redact } from "./redact.js";

describe("buildClientConfig", () => {
  it("requires TLS for remote hosts", () => {
    const { config, tlsVerified } = buildClientConfig("postgresql://ro:pw@db.example.supabase.co:5432/postgres");
    expect(config.ssl).toEqual({ rejectUnauthorized: false });
    expect(tlsVerified).toBe(false);
  });
  it("refuses sslmode=disable for remote hosts", () => {
    expect(() => buildClientConfig("postgresql://ro:pw@db.example.com/postgres?sslmode=disable")).toThrow(LiveDbError);
  });
  it("allows plain connections to localhost", () => {
    expect(buildClientConfig("postgresql://postgres:postgres@127.0.0.1:54322/postgres").config.ssl).toBe(false);
  });
  it("strips ssl parameters so they can't override the TLS settings", () => {
    const { config } = buildClientConfig("postgresql://ro:pw@db.example.com/postgres?sslmode=no-verify&sslrootcert=x");
    expect(config.connectionString).not.toMatch(/ssl/);
  });
  it("rejects other protocols", () => {
    expect(() => buildClientConfig("mysql://u:p@h/db")).toThrow(LiveDbError);
  });
});

describe("redact", () => {
  it("removes the connection string and password", () => {
    const url = "postgresql://ro:s3cr%40t@db.example.com/postgres";
    const msg = redact(`failed for ${url}; password s3cr@t rejected`, url);
    expect(msg).not.toContain("s3cr");
    expect(msg).toContain("[redacted]");
  });
  it("removes credentials from any other URL in the message", () => {
    expect(redact("could not reach postgres://other:pw@host/db", "postgres://a:b@c/d")).toBe("could not reach postgres://[redacted]@host/db");
  });
});
