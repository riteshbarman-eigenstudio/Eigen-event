import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { roles, can, type Role } from "@/lib/auth/permissions";
import { addMember, admin, anonymous, cleanUp, eventRow, newOrg, type TestUser } from "./helpers";

let orgA: string;
let orgB: string;
let ownerB: TestUser;
const team = {} as Record<Role, TestUser>;
const uploaded: string[] = [];
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

beforeAll(async () => {
  const a = await newOrg("Org A");
  const b = await newOrg("Org B");
  orgA = a.id;
  orgB = b.id;
  ownerB = b.owner;
  team.owner = a.owner;
  for (const role of roles.filter((r) => r !== "owner")) team[role] = await addMember(orgA, role);
});

afterAll(async () => {
  if (uploaded.length) await admin.storage.from("event-images").remove(uploaded);
  await cleanUp();
});

function createArgs(orgId: string, overrides: Record<string, unknown> = {}) {
  const row = eventRow(orgId);
  return {
    org: orgId,
    details: { ...row, summary: "Short", description: "", category: "conference", language: "en", tags: ["a"], venue: "Pune", timezone: "Asia/Kolkata", visibility: "public", ...overrides },
    ticket: { name: "General", price_minor: 49900, quantity: 50 },
    publish: false,
  };
}

async function makeEvent(overrides: Record<string, unknown> = {}, publish = true) {
  const args = { ...createArgs(orgA, overrides), publish };
  const { data, error } = await team.owner.db.rpc("create_event", args);
  if (error) throw error;
  return { id: data as string, slug: args.details.slug as string };
}

const publicEvent = async (slug: string) => (await anonymous().rpc("get_public_event", { event_slug: slug })).data as Record<string, any> | null;

describe("create_event", () => {
  it("saves the event with its first ticket", async () => {
    const { id } = await makeEvent();
    const { data } = await team.volunteer.db.from("events").select("status, summary, ticket_types(name, price_minor, currency)").eq("id", id).single();
    expect(data).toMatchObject({ status: "on-sale", summary: "Short", ticket_types: [{ name: "General", price_minor: 49900, currency: "INR" }] });
  });

  it.each(roles)("follows the role rules for %s", async (role) => {
    const { error } = await team[role].db.rpc("create_event", createArgs(orgA));
    expect(error === null).toBe(can(role, "events:edit"));
  });

  it("cannot create into another organisation", async () => {
    expect((await ownerB.db.rpc("create_event", createArgs(orgA))).error?.code).toBe("42501");
  });

  it("saves nothing when the ticket is invalid", async () => {
    const args = createArgs(orgA);
    args.ticket.quantity = 0;
    expect((await team.owner.db.rpc("create_event", args)).error?.code).toBe("23514");
    expect((await admin.from("events").select("id").eq("slug", args.details.slug as string)).data).toEqual([]);
  });

  it("is closed to signed-out visitors", async () => {
    expect((await anonymous().rpc("create_event", createArgs(orgA))).error).not.toBeNull();
  });

  it("limits tags", async () => {
    const { error } = await team.owner.db.rpc("create_event", createArgs(orgA, { tags: Array.from({ length: 11 }, (_, i) => `t${i}`) }));
    expect(error?.code).toBe("23514");
  });
});

describe("publishing", () => {
  it("needs a ticket type", async () => {
    const { data } = await team.owner.db.from("events").insert(eventRow(orgA)).select("id").single();
    expect((await team.owner.db.from("events").update({ status: "on-sale" }).eq("id", data!.id)).error?.message).toContain("needs_ticket");
  });

  it("keeps at least one ticket while published", async () => {
    const { id } = await makeEvent();
    expect((await team.owner.db.from("ticket_types").delete().eq("event_id", id)).error?.message).toContain("needs_ticket");
    await team.owner.db.from("events").update({ status: "draft" }).eq("id", id);
    expect((await team.owner.db.from("ticket_types").delete().eq("event_id", id).select()).data).toHaveLength(1);
  });

  it("still lets an owner delete a published event", async () => {
    const { id } = await makeEvent();
    expect((await team.owner.db.from("events").delete().eq("id", id).select()).data).toHaveLength(1);
  });
});

describe("public pages", () => {
  it.each(["public", "unlisted"])("shows a published %s event with only safe fields", async (visibility) => {
    const { slug } = await makeEvent({ visibility });
    const event = await publicEvent(slug);
    expect(event).toMatchObject({ slug, visibility, organizer: "Org A", tickets: [{ name: "General", price_minor: 49900, currency: "INR" }] });
    expect(Object.keys(event!)).not.toEqual(expect.arrayContaining(["organization_id"]));
    expect(Object.keys(event!)).not.toContain("capacity");
    expect(Object.keys(event!.tickets[0])).not.toContain("quantity");
  });

  it("hides drafts and private events", async () => {
    expect(await publicEvent((await makeEvent({}, false)).slug)).toBeNull();
    expect(await publicEvent((await makeEvent({ visibility: "private" })).slug)).toBeNull();
    expect(await publicEvent("no-such-event")).toBeNull();
  });

  it("gives signed-out visitors no way to list events", async () => {
    expect((await anonymous().from("events").select("slug")).error?.code).toBe("42501");
  });

  it("lists only public events for the sitemap", async () => {
    const shown = await makeEvent({ visibility: "public" });
    const unlisted = await makeEvent({ visibility: "unlisted" });
    const draft = await makeEvent({}, false);
    const slugs = ((await anonymous().rpc("list_public_events")).data as { slug: string }[]).map((e) => e.slug);
    expect(slugs).toContain(shown.slug);
    expect(slugs).not.toContain(unlisted.slug);
    expect(slugs).not.toContain(draft.slug);
  });
});

describe("event images", () => {
  const upload = (db: TestUser["db"], path: string, type = "image/png", body: Uint8Array = png) =>
    db.storage.from("event-images").upload(path, new Blob([body as BlobPart], { type }), { contentType: type });
  const path = (org: string) => `${org}/test/${crypto.randomUUID()}.png`;

  it.each(roles)("follows the role rules for %s", async (role) => {
    const file = path(orgA);
    const { error } = await upload(team[role].db, file);
    if (!error) uploaded.push(file);
    expect(error === null).toBe(can(role, "events:edit"));
  });

  it("keeps organisations in their own folder", async () => {
    expect((await upload(ownerB.db, path(orgA))).error).not.toBeNull();
    expect((await upload(ownerB.db, "not-an-org/x.png")).error).not.toBeNull();
  });

  it("refuses signed-out uploads, other types and large files", async () => {
    expect((await upload(anonymous(), path(orgA))).error).not.toBeNull();
    expect((await upload(team.owner.db, path(orgA), "image/svg+xml")).error).not.toBeNull();
    expect((await upload(team.owner.db, path(orgA), "image/png", new Uint8Array(2 * 1024 * 1024 + 1))).error).not.toBeNull();
  });

  it("does not let an event point at another organisation's image", async () => {
    const { id } = await makeEvent();
    expect((await team.owner.db.from("events").update({ thumbnail_path: `${orgB}/x.png` }).eq("id", id)).error?.code).toBe("23514");
  });
});
