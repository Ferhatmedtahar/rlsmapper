import type { CodeRuleMeta } from "../context.js";

export const meta: CodeRuleMeta = {
  id: "C09",
  title: "Admin route checks the user but not the role",
  name: "admin-no-role-check",
  headline: [
    "admin endpoint checks that someone is signed in, but not that they're an admin",
    "admin endpoints check that someone is signed in, but not that they're an admin",
  ],
  fix: "Check the user's role before the query, or name your role helper in roleGuards and your role names in adminRoles in rlsmapper.config.json.",
  severity: "high",
  summary: "An admin route uses the secret key after checking that a user is signed in, but any signed-in user passes that check.",
};
