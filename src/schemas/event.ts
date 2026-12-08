// Server-side validation for event and ticket forms.
import { z } from "zod";
import { categories, formats, languages, visibilities } from "@/lib/events/options";
import { slugify } from "@/lib/events/slug";
import { isTimeZone, zonedToUtc } from "@/lib/events/time";

const keys = <T extends object>(map: T) => Object.keys(map) as [keyof T & string, ...(keyof T & string)[]];
const text = (max: number) => z.string().trim().max(max, `Use ${max} characters or fewer.`);
const date = z.iso.date("Pick a date.");
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a time.");
const count = z.coerce.number("Enter a number.").int("Use a whole number.").min(1, "Enter a number above 0.").max(1_000_000, "That is too large.");

const detailsShape = {
  name: text(160).min(1, "Give your event a name."),
  summary: text(300).default(""),
  description: text(10_000).default(""),
  category: z.enum(["", ...keys(categories)]).default(""),
  language: z.enum(keys(languages)).default("en"),
  tags: z
    .string()
    .default("")
    .transform((v) => [...new Set(v.split(",").map((t) => t.trim()).filter(Boolean))])
    .pipe(z.array(z.string().max(30, "Keep each tag within 30 characters.")).max(10, "Use up to 10 tags.")),
  format: z.enum(keys(formats)),
  venue: text(200).default(""),
  date,
  time,
  endDate: date,
  endTime: time,
  timezone: z.string().refine(isTimeZone, "Pick a time zone."),
  capacity: count,
  visibility: z.enum(keys(visibilities)),
  slug: z.string().default(""),
};

type Details = z.output<z.ZodObject<typeof detailsShape>>;

/** Rules that involve more than one field, then the values the database stores. */
function finish<T extends Details>(value: T, ctx: z.RefinementCtx) {
  const fail = (field: string, message: string) => ctx.addIssue({ code: "custom", path: [field], message });
  const slug = slugify(value.slug || value.name);
  if (!slug) fail("slug", "Use letters or numbers in the page address.");
  if (value.format !== "virtual" && !value.venue) fail("venue", "Add a venue or city.");
  const startsAt = zonedToUtc(value.date, value.time, value.timezone);
  const endsAt = zonedToUtc(value.endDate, value.endTime, value.timezone);
  if (endsAt <= startsAt) fail("endTime", "The event must end after it starts.");
  return { ...value, slug, startsAt, endsAt };
}

export const eventDetailsSchema = z.object(detailsShape).transform(finish);

const ticketShape = {
  ticketName: text(120).min(1, "Name the ticket."),
  price: z
    .string()
    .trim()
    .min(1, "Enter a price (0 for free).")
    .transform(Number)
    .pipe(z.number("Enter a price.").int("Use a whole amount.").min(0, "A price cannot be negative.").max(1_000_000, "That is too large.")),
  quantity: count,
};

export const ticketSchema = z.object(ticketShape);

export const createEventSchema = z
  .object({ ...detailsShape, ...ticketShape, publish: z.enum(["true", "false"]).transform((v) => v === "true") })
  .superRefine((value, ctx) => {
    if (value.quantity > value.capacity) ctx.addIssue({ code: "custom", path: ["quantity"], message: `Cannot exceed the capacity of ${value.capacity}.` });
  })
  .transform(finish);

export type EventDetails = z.output<typeof eventDetailsSchema>;
export type NewEvent = z.output<typeof createEventSchema>;
export type TicketInput = z.output<typeof ticketSchema>;
