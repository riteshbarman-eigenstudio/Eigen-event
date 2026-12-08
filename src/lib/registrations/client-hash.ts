import { createHmac } from "node:crypto";

/**
 * A keyed hash of the caller's network address, to limit repeat bookings without storing the address.
 * `forwarded` is the x-forwarded-for header, which the host sets.
 */
export function clientHash(forwarded: string | null, secret: string) {
  const address = forwarded?.split(",")[0].trim() || "unknown";
  return createHmac("sha256", secret).update(address).digest("hex");
}
