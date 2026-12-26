import type { Chain } from "./calls/chain.js";

export const OWNER_NAME_GUESSES = ["user_id", "owner_id", "author_id", "created_by", "profile_id", "account_id"];

/** When the schema doesn't name a table's owner column, guess it from the column names the query uses. */
export function guessOwnerColumn(chain: Chain): string | undefined {
  const used = new Set(chain.filters.map((f) => f.column));
  return OWNER_NAME_GUESSES.find((c) => used.has(c));
}
