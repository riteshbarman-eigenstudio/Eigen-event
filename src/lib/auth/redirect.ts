/** Returns `next` only if it is a path inside this app, so sign-in cannot send people elsewhere. */
export function safeRedirect(next: unknown, fallback = "/dashboard"): string {
  if (typeof next !== "string") return fallback;
  // Browsers drop tabs and new lines and treat "\" as "/", which can turn a path into another host.
  if (/[\\\u0000-\u001f]/.test(next)) return fallback;
  if (!next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}
