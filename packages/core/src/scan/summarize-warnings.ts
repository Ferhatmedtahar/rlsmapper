import { SNAPSHOT_PATH } from "../schema/snapshot/store.js";

const MISSING = /relation "[^"]+" does not exist|schema "[^"]+" does not exist/;

/**
 * Turns hundreds of replay errors into a line or two. Most come from tables
 * made in the Supabase dashboard, which the migrations change but never create.
 */
export function summarizeReplayWarnings(warnings: string[]): string[] {
  if (!warnings.length) return [];
  const missing = warnings.filter((w) => MISSING.test(w)).length;
  const other = warnings.length - missing;
  const lines: string[] = [];
  if (missing) {
    lines.push(
      `${missing} migration ${missing === 1 ? "statement changes a table" : "statements change tables"} your migrations never create, so the database checks only saw part of your schema. The tables were probably made in the Supabase dashboard. Run \`rlsmapper pull\` to read the real schema into ${SNAPSHOT_PATH}.`,
    );
  }
  if (other) lines.push(`${other} other migration ${other === 1 ? "statement" : "statements"} couldn't run. See them with --format json.`);
  return lines;
}
