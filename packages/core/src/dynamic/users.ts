import { randomBytes } from "node:crypto";
import { call, type Keys } from "./http.js";

export interface TestUser {
  id: string;
  email: string;
  token: string;
}

export async function createUser(base: URL, keys: Keys, label: string): Promise<TestUser> {
  const email = `rlsmapper-${label}-${randomBytes(4).toString("hex")}@example.test`;
  const password = randomBytes(24).toString("base64url");
  const created = await call(base, "/auth/v1/admin/users", {
    method: "POST",
    key: keys.secret,
    body: { email, password, email_confirm: true },
  });
  const id = (created.data as { id?: string } | null)?.id;
  if (created.status >= 300 || !id) throw new Error(`Could not create test user ${label} (HTTP ${created.status}).`);
  const session = await call(base, "/auth/v1/token?grant_type=password", {
    method: "POST",
    key: keys.publishable,
    body: { email, password },
  });
  const token = (session.data as { access_token?: string } | null)?.access_token;
  if (!token) throw new Error(`Could not sign in test user ${label} (HTTP ${session.status}).`);
  return { id, email, token };
}

export async function deleteUser(base: URL, keys: Keys, user: TestUser): Promise<void> {
  await call(base, `/auth/v1/admin/users/${user.id}`, { method: "DELETE", key: keys.secret });
}
