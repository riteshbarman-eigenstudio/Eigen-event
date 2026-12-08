// Server-side validation for the public booking form.
import { z } from "zod";

export const maxPerBooking = 10;

const email = z.string().trim().toLowerCase().max(320).pipe(z.email("Enter a valid email."));
const name = z.string().trim().min(1, "Enter your name.").max(120, "Use 120 characters or fewer.");
const ticketId = z.uuid();

/** Quantities arrive as one field per ticket type, named qty_<id>. */
export const bookingSchema = z
  .object({ name, email })
  .catchall(z.unknown())
  .transform((value, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", path: ["tickets"], message });
    const items: { ticket_type_id: string; quantity: number }[] = [];
    for (const [key, raw] of Object.entries(value)) {
      if (!key.startsWith("qty_") || raw === "" || raw === "0") continue;
      const quantity = Number(raw);
      const id = ticketId.safeParse(key.slice(4));
      if (!id.success || !Number.isInteger(quantity) || quantity < 1) fail("Choose a whole number of tickets.");
      else items.push({ ticket_type_id: id.data, quantity });
    }
    const total = items.reduce((n, item) => n + item.quantity, 0);
    if (total > maxPerBooking) fail(`You can book up to ${maxPerBooking} tickets at a time.`);
    else if (total === 0 && ctx.issues.length === 0) fail("Choose at least one ticket.");
    return { name: value.name, email: value.email, items };
  });

export type Booking = z.output<typeof bookingSchema>;
