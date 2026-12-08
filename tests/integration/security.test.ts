import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { roles, can, type Role } from "@/lib/auth/permissions";
import { addMember, admin, anonymous, cleanUp, eventRow, newOrg, newToken, newUser, type TestUser } from "./helpers";

const tables = ["profiles", "organizations", "memberships", "invitations", "events", "ticket_types"];

let orgA: string;
let orgB: string;
let ownerB: TestUser;
let eventA: string;
const team = {} as Record<Role, TestUser>;

beforeAll(async () => {
  const a = await newOrg("Org A");
  const b = await newOrg("Org B");
  orgA = a.id;
  orgB = b.id;
  ownerB = b.owner;
  team.owner = a.owner;
  for (const role of roles.filter((r) => r !== "owner")) team[role] = await addMember(orgA, role);
  const { data, error } = await team.owner.db.from("events").insert(eventRow(orgA)).select("id").single();
  if (error) throw error;
  eventA = data.id;
  const ticket = await team.owner.db.from("ticket_types").insert({ event_id: eventA, name: "General", price_minor: 0, quantity: 10 });
  if (ticket.error) throw ticket.error;
});

afterAll(cleanUp);

describe("signed out", () => {
  it.each(tables)("cannot read %s", async (table) => {
    const { data, error } = await anonymous().from(table).select("*");
    expect(error?.code).toBe("42501");
    expect(data).toBeNull();
  });

  it("cannot create an organisation", async () => {
    expect((await anonymous().rpc("create_organization", { org_name: "Nope" })).error).not.toBeNull();
  });
});

describe("one organisation cannot reach another", () => {
  it.each([
    ["organizations", "id"],
    ["memberships", "organization_id"],
    ["events", "organization_id"],
  ])("hides %s", async (table, column) => {
    const { data, error } = await ownerB.db.from(table).select("*").eq(column, orgA);
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it("hides tickets and profiles", async () => {
    expect((await ownerB.db.from("ticket_types").select("*").eq("event_id", eventA)).data).toEqual([]);
    expect((await ownerB.db.from("profiles").select("*").eq("id", team.owner.id)).data).toEqual([]);
  });

  it("blocks writes into the other organisation", async () => {
    expect((await ownerB.db.from("events").insert(eventRow(orgA))).error?.code).toBe("42501");
    expect((await ownerB.db.from("ticket_types").insert({ event_id: eventA, name: "X", price_minor: 0, quantity: 1 })).error?.code).toBe("42501");
    expect((await ownerB.db.from("events").update({ name: "Hijacked" }).eq("id", eventA).select()).data).toEqual([]);
    expect((await ownerB.db.from("events").delete().eq("id", eventA).select()).data).toEqual([]);
    expect((await ownerB.db.from("memberships").delete().eq("organization_id", orgA).select()).data).toEqual([]);
  });

  it("blocks moving an event into the other organisation", async () => {
    expect((await team.owner.db.from("events").update({ organization_id: orgB }).eq("id", eventA)).error?.code).toBe("42501");
  });
});

describe.each(roles)("%s", (role) => {
  it("can read the organisation and its events", async () => {
    expect((await team[role].db.from("events").select("id").eq("id", eventA)).data).toHaveLength(1);
    expect((await team[role].db.from("organizations").select("id").eq("id", orgA)).data).toHaveLength(1);
  });

  it(`${can(role, "events:edit") ? "can" : "cannot"} create and edit events`, async () => {
    const created = await team[role].db.from("events").insert(eventRow(orgA)).select("id");
    expect(created.error === null).toBe(can(role, "events:edit"));
    const updated = await team[role].db.from("events").update({ venue: role }).eq("id", eventA).select("id");
    expect(updated.data?.length ?? 0).toBe(can(role, "events:edit") ? 1 : 0);
  });

  it(`${can(role, "events:delete") ? "can" : "cannot"} delete events`, async () => {
    const { data } = await admin.from("events").insert(eventRow(orgA)).select("id").single();
    const removed = await team[role].db.from("events").delete().eq("id", data!.id).select("id");
    expect(removed.data?.length ?? 0).toBe(can(role, "events:delete") ? 1 : 0);
  });

  it(`${can(role, "organization:edit") ? "can" : "cannot"} edit the organisation`, async () => {
    const { data } = await team[role].db.from("organizations").update({ name: "Org A" }).eq("id", orgA).select("id");
    expect(data?.length ?? 0).toBe(can(role, "organization:edit") ? 1 : 0);
  });

  it(`${can(role, "members:manage") ? "can" : "cannot"} invite people`, async () => {
    const { error } = await team[role].db.from("invitations").insert({ organization_id: orgA, email: "x@test.example", role: "volunteer", token_hash: newToken().hash });
    expect(error === null).toBe(can(role, "members:manage"));
  });
});

describe("protected fields", () => {
  it("lets people rename themselves but not change their stored email", async () => {
    const { db, id } = team.volunteer;
    expect((await db.from("profiles").update({ full_name: "New Name" }).eq("id", id)).error).toBeNull();
    expect((await db.from("profiles").update({ email: "other@test.example" }).eq("id", id)).error?.code).toBe("42501");
  });

  it("does not let anyone add a membership directly", async () => {
    const stranger = await newUser();
    expect((await stranger.db.from("memberships").insert({ organization_id: orgA, user_id: stranger.id, role: "owner" })).error?.code).toBe("42501");
  });

  it("does not let a member raise their own role", async () => {
    const { db, id } = team.manager;
    expect((await db.from("memberships").update({ role: "owner" }).eq("user_id", id).select()).data).toEqual([]);
  });

  it("allows only one organisation per person", async () => {
    expect((await team.owner.db.rpc("create_organization", { org_name: "Second" })).error?.message).toContain("already_in_organization");
  });
});

describe("last owner", () => {
  it("cannot be removed or demoted", async () => {
    const { owner, id } = await newOrg();
    expect((await owner.db.from("memberships").delete().eq("user_id", owner.id)).error?.message).toContain("last_owner");
    expect((await owner.db.from("memberships").update({ role: "manager" }).eq("user_id", owner.id)).error?.message).toContain("last_owner");
    const second = await addMember(id, "owner");
    expect((await second.db.from("memberships").delete().eq("user_id", owner.id).select()).data).toHaveLength(1);
  });
});

describe("invitations", () => {
  async function invite(email: string, extra: Record<string, unknown> = {}) {
    const { token, hash } = newToken();
    const { error } = await admin.from("invitations").insert({ organization_id: orgA, email, role: "door_staff", token_hash: hash, ...extra });
    if (error) throw error;
    return token;
  }

  it("adds the invited person once, with the invited role", async () => {
    const guest = await newUser();
    const token = await invite(guest.email.toUpperCase());
    expect((await guest.db.rpc("accept_invitation", { token })).data).toBe(orgA);
    expect((await guest.db.from("memberships").select("role").eq("user_id", guest.id).single()).data?.role).toBe("door_staff");
    expect((await guest.db.rpc("accept_invitation", { token })).error?.message).toContain("invalid_invitation");
  });

  it("refuses another person, an expired link and a made-up token", async () => {
    const guest = await newUser();
    const forSomeoneElse = await invite("someone-else@test.example");
    const expired = await invite(guest.email, { expires_at: "2020-01-01T00:00:00Z" });
    for (const token of [forSomeoneElse, expired, newToken().token]) {
      expect((await guest.db.rpc("accept_invitation", { token })).error?.message).toContain("invalid_invitation");
    }
  });

  it("refuses someone who already belongs to an organisation", async () => {
    const token = await invite(ownerB.email);
    expect((await ownerB.db.rpc("accept_invitation", { token })).error?.message).toContain("already_in_organization");
  });
});

describe("data rules", () => {
  it.each([
    ["an end before the start", { ends_at: "2027-03-13T09:00:00Z" }],
    ["no capacity", { capacity: 0 }],
    ["a blank name", { name: "   " }],
    ["a malformed address", { slug: "Not A Slug" }],
  ])("rejects an event with %s", async (_label, overrides) => {
    expect((await team.owner.db.from("events").insert(eventRow(orgA, overrides))).error?.code).toBe("23514");
  });

  it("rejects a repeated address, even from another organisation", async () => {
    const row = eventRow(orgA);
    await team.owner.db.from("events").insert(row);
    expect((await ownerB.db.from("events").insert({ ...row, organization_id: orgB })).error?.code).toBe("23505");
  });

  it("rejects a negative price and a zero quantity", async () => {
    for (const bad of [{ price_minor: -1, quantity: 1 }, { price_minor: 0, quantity: 0 }]) {
      expect((await team.owner.db.from("ticket_types").insert({ event_id: eventA, name: "Bad", ...bad })).error?.code).toBe("23514");
    }
  });
});
