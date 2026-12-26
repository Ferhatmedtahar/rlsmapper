import { describe, expect, it } from "vitest";
import { parsePullOptions } from "./options.js";

describe("parsePullOptions", () => {
  it("refuses a connection string on the command line", () => {
    expect(() => parsePullOptions(["--db-url", "x"])).toThrow(/environment variable/);
    expect(() => parsePullOptions(["postgresql://u:p@h/db"])).toThrow(/environment variable/);
  });
  it("reads the env var name and CA file", () => {
    expect(parsePullOptions(["--db-url-env", "PROD_RO_URL", "--ca-file", "ca.pem"])).toEqual({
      dir: ".",
      envName: "PROD_RO_URL",
      caFile: "ca.pem",
      check: false,
    });
  });
});
