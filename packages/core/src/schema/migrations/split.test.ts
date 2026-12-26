import { describe, expect, it } from "vitest";
import { splitSql } from "./split.js";

describe("splitSql", () => {
  it("splits on top-level semicolons", () => {
    expect(splitSql("select 1; select 2;")).toEqual(["select 1", "select 2"]);
  });
  it("keeps semicolons inside strings, identifiers and dollar quotes", () => {
    const sql = `insert into t values ('a;b', 'it''s'); create function f() returns int as $body$ select 1; $body$ language sql; select "we;ird";`;
    expect(splitSql(sql)).toHaveLength(3);
  });
  it("ignores comments", () => {
    expect(splitSql("-- a; b\nselect 1; /* c; d */ select 2;\n-- end")).toEqual(["-- a; b\nselect 1", "/* c; d */ select 2"]);
  });
  it("handles escape strings", () => {
    expect(splitSql("select E'a\\';b'; select 2")).toHaveLength(2);
  });
});
