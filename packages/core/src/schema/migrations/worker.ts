import { parentPort, workerData } from "node:worker_threads";
import { replayInProcess } from "./replay-in-process.js";

const { root, files, exposedSchemas } = workerData as { root: string; files: string[]; exposedSchemas: string[] };

replayInProcess(root, files, exposedSchemas).then(
  (snapshot) => parentPort?.postMessage({ ok: true, snapshot }),
  (err: unknown) => parentPort?.postMessage({ ok: false, error: err instanceof Error ? err.message : String(err) }),
);
