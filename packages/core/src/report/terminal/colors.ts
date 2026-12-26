import type { Severity } from "../../findings/finding.js";

export type Paint = (text: string) => string;

export function palette(enabled: boolean) {
  const code = (open: number, close: number): Paint => (t) => (enabled ? `\u001b[${open}m${t}\u001b[${close}m` : t);
  const bold = code(1, 22);
  const dim = code(2, 22);
  const red = code(31, 39);
  const yellow = code(33, 39);
  const green = code(32, 39);
  const cyan = code(36, 39);
  const severity: Record<Severity, Paint> = {
    critical: (t) => bold(red(t)),
    high: red,
    medium: yellow,
    low: cyan,
    info: dim,
  };
  return { bold, dim, red, yellow, green, cyan, severity };
}
