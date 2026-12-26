/** Removes the connection string, the password and user:password pairs from a message. */
export function redact(message: string, connectionString: string): string {
  let out = message;
  const secrets = new Set<string>([connectionString]);
  try {
    const url = new URL(connectionString);
    if (url.password) {
      secrets.add(url.password);
      secrets.add(decodeURIComponent(url.password));
    }
  } catch {
    // not a URL; the whole string is already in the set
  }
  for (const s of [...secrets].sort((a, b) => b.length - a.length)) {
    if (s.length >= 4) out = out.split(s).join("[redacted]");
  }
  return out.replace(/(postgres(?:ql)?:\/\/)[^\s@/]+@/gi, "$1[redacted]@");
}
