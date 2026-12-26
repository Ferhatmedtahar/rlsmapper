import { Worker } from "node:worker_threads";
import type { SchemaSnapshot } from "../model.js";

export const REPLAY_TIMEOUT_MS = Number(process.env.RLSMAPPER_REPLAY_TIMEOUT_MS ?? 60_000);

function workerUrl(): { url: URL; execArgv: string[] } {
  const fromSource = import.meta.url.endsWith(".ts");
  return {
    url: new URL(fromSource ? "./worker.ts" : "./worker.js", import.meta.url),
    execArgv: fromSource ? ["--import", "tsx"] : [],
  };
}

/**
 * Replays migrations in a worker thread with a time limit, because PGlite
 * ignores statement_timeout and a migration that never ends would hang the scan.
 */
export function loadSchemaFromMigrations(
  root: string,
  files: string[],
  exposedSchemas: string[],
  timeoutMs = REPLAY_TIMEOUT_MS,
): Promise<SchemaSnapshot> {
  const { url, execArgv } = workerUrl();
  const worker = new Worker(url, { workerData: { root, files, exposedSchemas }, execArgv });
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      void worker.terminate();
      reject(new Error(`Replaying the migrations took longer than ${timeoutMs / 1000} s, so a statement may never finish. The scan stopped.`));
    }, timeoutMs);
    worker.once("message", (msg: { ok: boolean; snapshot?: SchemaSnapshot; error?: string }) => {
      clearTimeout(timer);
      void worker.terminate();
      if (msg.ok && msg.snapshot) resolve(msg.snapshot);
      else reject(new Error(`Could not replay the migrations: ${msg.error}`));
    });
    worker.once("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}
