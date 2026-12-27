import type { ScanProgress } from "@rlsmapper/core";

const FRAMES = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
const LABELS: Record<ScanProgress["step"], string> = {
  schema: "Reading your schema",
  code: "Reading your code",
  endpoints: "Finding endpoints",
  checks: "Running checks",
};

/**
 * Shows each scan step on stderr while it runs, then a tick with what it found.
 * Writes are synchronous on a terminal, so the line moves even while parsing
 * blocks the event loop.
 */
export function createSpinner(color: boolean) {
  const out = process.stderr;
  const green = (t: string) => (color ? `\u001b[32m${t}\u001b[39m` : t);
  const dim = (t: string) => (color ? `\u001b[2m${t}\u001b[22m` : t);
  let frame = 0;
  let line = "";
  let started = 0;
  let lastDraw = 0;
  let timer: NodeJS.Timeout | undefined;

  const draw = () => {
    frame = (frame + 1) % FRAMES.length;
    out.write(`\r\u001b[K${green(FRAMES[frame]!)} ${line}`);
    lastDraw = Date.now();
  };

  return {
    update(e: ScanProgress) {
      const label = LABELS[e.step];
      if (e.status === "start") {
        started = Date.now();
        line = `${label}…`;
        draw();
        timer ??= setInterval(draw, 80);
      } else if (e.status === "progress") {
        line = `${label}… ${dim(`${e.done}/${e.total}`)}`;
        if (Date.now() - lastDraw > 60) draw();
      } else {
        const secs = ((Date.now() - started) / 1000).toFixed(1);
        out.write(`\r\u001b[K${green("✓")} ${label}${e.detail ? ` ${dim(`· ${e.detail}`)}` : ""} ${dim(`${secs}s`)}\n`);
        line = "";
      }
    },
    stop() {
      if (timer) clearInterval(timer);
      if (line) out.write("\r\u001b[K");
      out.write("\n");
    },
  };
}
