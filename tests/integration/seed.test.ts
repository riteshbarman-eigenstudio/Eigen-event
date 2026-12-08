import { describe, expect, it } from "vitest";
import { anonymous } from "./helpers";

// Needs the seed data: `npm run db:reset`.
describe("seed data", () => {
  it.each(["owner@alpha.example", "door_staff@beta.example"])("lets %s sign in and see only their organisation", async (email) => {
    const db = anonymous();
    expect((await db.auth.signInWithPassword({ email, password: "local-password-123" })).error).toBeNull();
    expect((await db.from("organizations").select("name")).data).toHaveLength(1);
    expect((await db.from("memberships").select("role")).data).toHaveLength(5);
  });
});
