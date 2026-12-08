import { createHash, randomBytes } from "node:crypto";

/** The token goes in the invite link; only its hash is stored (see accept_invitation). */
export function newInviteToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: createHash("sha256").update(token).digest("hex") };
}
