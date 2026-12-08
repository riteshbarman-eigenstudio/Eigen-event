import { execFileSync } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Role } from "@/lib/auth/permissions";

/** Connection details of the LOCAL stack, read from the CLI so no key is stored in the repo. */
function localEnv() {
  const out = execFileSync("npx", ["supabase", "status", "-o", "env"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const env = Object.fromEntries([...out.matchAll(/^([A-Z0-9_]+)="?(.*?)"?$/gm)].map((m) => [m[1], m[2]]));
  const url = env.API_URL ?? "";
  // These tests create and delete data, so refuse anything but a local database.
  if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) throw new Error("Integration tests only run against a local Supabase. Run `npx supabase start`.");
  return { url, publishable: env.PUBLISHABLE_KEY, secret: env.SECRET_KEY };
}

const env = localEnv();
const options = { auth: { persistSession: false, autoRefreshToken: false } };

export const admin = createClient(env.url, env.secret, options);
export const anonymous = () => createClient(env.url, env.publishable, options);

const createdUsers: string[] = [];
const createdOrgs: string[] = [];

export interface TestUser {
  id: string;
  email: string;
  db: SupabaseClient;
}

export async function newUser(name = "Test Person"): Promise<TestUser> {
  const email = `${randomUUID()}@test.example`;
  const password = randomBytes(18).toString("base64url");
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } });
  if (error) throw error;
  createdUsers.push(data.user.id);
  const db = anonymous();
  const signedIn = await db.auth.signInWithPassword({ email, password });
  if (signedIn.error) throw signedIn.error;
  return { id: data.user.id, email, db };
}

export async function newOrg(name = "Test Org") {
  const owner = await newUser("Owner");
  const { data, error } = await owner.db.rpc("create_organization", { org_name: name });
  if (error) throw error;
  createdOrgs.push(data as string);
  return { id: data as string, owner };
}

export async function addMember(orgId: string, role: Role) {
  const user = await newUser(role);
  const { error } = await admin.from("memberships").insert({ organization_id: orgId, user_id: user.id, role });
  if (error) throw error;
  return user;
}

export function eventRow(orgId: string, overrides: Record<string, unknown> = {}) {
  return {
    organization_id: orgId,
    slug: `event-${randomUUID()}`,
    name: "Demo Summit",
    format: "in-person",
    starts_at: "2027-03-14T09:00:00Z",
    ends_at: "2027-03-14T17:00:00Z",
    capacity: 100,
    ...overrides,
  };
}

export function newToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: createHash("sha256").update(token).digest("hex") };
}

export async function cleanUp() {
  // Organisations first: removing a user who is the last owner is blocked by design.
  if (createdOrgs.length) await admin.from("organizations").delete().in("id", createdOrgs.splice(0));
  for (const id of createdUsers.splice(0)) await admin.auth.admin.deleteUser(id);
}
