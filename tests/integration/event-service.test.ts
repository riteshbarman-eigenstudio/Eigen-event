import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as service from "@/lib/events/service";
import { createEventSchema, eventDetailsSchema } from "@/schemas/event";
import { addMember, admin, anonymous, cleanUp, newOrg, type TestUser } from "./helpers";

let org: string;
let owner: TestUser;
let volunteer: TestUser;
let outsider: TestUser;
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);

beforeAll(async () => {
  const a = await newOrg("Service Org");
  org = a.id;
  owner = a.owner;
  volunteer = await addMember(org, "volunteer");
  outsider = (await newOrg("Other Org")).owner;
});

afterAll(async () => {
  const { data } = await admin.storage.from("event-images").list(org, { limit: 100 });
  for (const folder of data ?? []) {
    const files = await admin.storage.from("event-images").list(`${org}/${folder.name}`);
    await admin.storage.from("event-images").remove((files.data ?? []).map((f) => `${org}/${folder.name}/${f.name}`));
  }
  await cleanUp();
});

// The typed client of the service and the untyped test client are the same object.
const db = (user: TestUser) => user.db as unknown as service.Db;

const form = (overrides: Record<string, string> = {}) => ({
  name: "Service Summit",
  summary: "Short",
  description: "Long text",
  category: "meetup",
  language: "hi",
  tags: "one, two",
  format: "in-person",
  venue: "Pune",
  date: "2027-03-14",
  time: "09:00",
  endDate: "2027-03-15",
  endTime: "17:00",
  timezone: "Asia/Kolkata",
  capacity: "100",
  visibility: "public",
  slug: `service-${crypto.randomUUID()}`,
  ticketName: "General",
  price: "499",
  quantity: "50",
  publish: "false",
  ...overrides,
});

async function create(overrides: Record<string, string> = {}) {
  const input = createEventSchema.parse(form(overrides));
  const result = await service.createEvent(db(owner), org, input);
  if (!result.ok) throw new Error(result.error);
  return { id: result.data, input };
}

describe("creating and reading", () => {
  it("returns what was saved, with tickets", async () => {
    const { id, input } = await create();
    const found = await service.getEvent(db(volunteer), id);
    expect(found?.event).toMatchObject({
      slug: input.slug,
      tagline: "Short",
      city: "Pune",
      category: "meetup",
      language: "hi",
      tags: ["one", "two"],
      status: "draft",
      startsAt: "2027-03-14T03:30:00.000Z",
      endsAt: "2027-03-15T11:30:00.000Z",
      thumbnailUrl: null,
    });
    expect(found?.tickets).toMatchObject([{ name: "General", price: 499, kind: "paid", total: 50, currency: "INR" }]);
    expect((await service.listEvents(db(owner))).map((e) => e.event.id)).toContain(id);
  });

  it("hides events from other organisations", async () => {
    const { id } = await create();
    expect(await service.getEvent(db(outsider), id)).toBeNull();
    expect((await service.listEvents(db(outsider))).map((e) => e.event.id)).not.toContain(id);
  });

  it("treats a malformed id as not found", async () => {
    expect(await service.getEvent(db(owner), "evt_old_demo")).toBeNull();
  });

  it("reports a taken address and a refused role", async () => {
    const { input } = await create();
    expect(await service.createEvent(db(owner), org, input)).toEqual({ ok: false, error: "slug_taken" });
    expect(await service.createEvent(db(volunteer), org, { ...input, slug: `x-${crypto.randomUUID()}` })).toEqual({ ok: false, error: "not_allowed" });
  });
});

describe("editing", () => {
  it("saves every detail", async () => {
    const { id } = await create();
    const slug = `renamed-${crypto.randomUUID()}`;
    const input = eventDetailsSchema.parse(form({ name: "Renamed", slug, format: "virtual", venue: "", category: "", tags: "", visibility: "unlisted" }));
    expect(await service.updateEvent(db(owner), id, input)).toEqual({ ok: true, data: null });
    expect((await service.getEvent(db(owner), id))?.event).toMatchObject({ name: "Renamed", slug, format: "virtual", city: "", category: "", tags: [], visibility: "unlisted" });
  });

  it("refuses people without the right role", async () => {
    const { id, input } = await create();
    for (const user of [volunteer, outsider]) {
      expect(await service.updateEvent(db(user), id, input)).toEqual({ ok: false, error: "not_allowed" });
      expect(await service.setPublished(db(user), id, true)).toEqual({ ok: false, error: "not_allowed" });
    }
  });

  it("publishes and unpublishes", async () => {
    const { id } = await create();
    await service.setPublished(db(owner), id, true);
    expect((await service.getEvent(db(owner), id))?.event.status).toBe("on-sale");
    await service.setPublished(db(owner), id, false);
    expect((await service.getEvent(db(owner), id))?.event.status).toBe("draft");
  });

  it("adds, edits and removes tickets", async () => {
    const { id } = await create();
    expect((await service.addTicket(db(owner), id, "INR", { ticketName: "VIP", price: 999, quantity: 5 })).ok).toBe(true);
    const vip = (await service.getEvent(db(owner), id))!.tickets.find((t) => t.name === "VIP")!;
    expect((await service.updateTicket(db(owner), vip.id, { ticketName: "VIP+", price: 0, quantity: 6 })).ok).toBe(true);
    expect((await service.getEvent(db(owner), id))!.tickets.find((t) => t.id === vip.id)).toMatchObject({ name: "VIP+", kind: "free", total: 6 });
    expect(await service.deleteTicket(db(volunteer), vip.id)).toEqual({ ok: false, error: "not_allowed" });
    expect((await service.deleteTicket(db(owner), vip.id)).ok).toBe(true);
  });

  it("will not remove the last ticket of a published event", async () => {
    const { id } = await create({ publish: "true" });
    const [only] = (await service.getEvent(db(owner), id))!.tickets;
    expect(await service.deleteTicket(db(owner), only.id)).toEqual({ ok: false, error: "needs_ticket" });
  });
});

describe("thumbnails", () => {
  it("uploads, replaces and removes the image", async () => {
    const { id } = await create();
    expect((await service.setThumbnail(db(owner), id, png)).ok).toBe(true);
    const first = (await service.getEvent(db(owner), id))!.event.thumbnailUrl!;
    expect((await fetch(first)).status).toBe(200);
    await service.setThumbnail(db(owner), id, png);
    const second = (await service.getEvent(db(owner), id))!.event.thumbnailUrl!;
    expect(second).not.toBe(first);
    expect((await fetch(`${first}?again`)).status).not.toBe(200);
    expect((await service.removeThumbnail(db(owner), id)).ok).toBe(true);
    expect((await service.getEvent(db(owner), id))!.event.thumbnailUrl).toBeNull();
  });

  it("refuses other files, large files and other roles", async () => {
    const { id } = await create();
    expect(await service.setThumbnail(db(owner), id, new TextEncoder().encode("<svg/>"))).toEqual({ ok: false, error: "bad_image" });
    const large = new Uint8Array(2 * 1024 * 1024 + 1);
    large.set(png);
    expect(await service.setThumbnail(db(owner), id, large)).toEqual({ ok: false, error: "too_large" });
    expect(await service.setThumbnail(db(volunteer), id, png)).toEqual({ ok: false, error: "not_allowed" });
  });
});

describe("public reading", () => {
  it("returns the published event for anyone", async () => {
    const { id, input } = await create({ publish: "true" });
    await service.setThumbnail(db(owner), id, png);
    const found = await service.getPublicEvent(anonymous() as unknown as service.Db, input.slug);
    expect(found).toMatchObject({ organizer: "Service Org", event: { name: "Service Summit", status: "on-sale" }, tickets: [{ name: "General", price: 499 }] });
    expect(found?.event.thumbnailUrl).toContain("/event-images/");
    expect((await service.listPublicEvents(anonymous() as unknown as service.Db)).map((e) => e.slug)).toContain(input.slug);
  });

  it("returns nothing for a draft", async () => {
    const { input } = await create();
    expect(await service.getPublicEvent(anonymous() as unknown as service.Db, input.slug)).toBeNull();
  });
});
