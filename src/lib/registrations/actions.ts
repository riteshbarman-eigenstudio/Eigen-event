"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { newInviteToken } from "@/lib/auth/invite-token";
import { formValues, parseForm, type FormState } from "@/lib/auth/form-state";
import { can, type Permission } from "@/lib/auth/permissions";
import { requireMembership } from "@/lib/auth/session";
import { getEvent } from "@/lib/events/service";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { bookingSchema } from "@/schemas/registration";
import { clientHash } from "./client-hash";
import { readGuestCsv } from "./import";
import { bookingMessage, doorMessage } from "./messages";
import { emailTicket } from "./notify";
import * as service from "./service";
import type { CheckInResult } from "./types";

const maxCsvBytes = 500_000;

/** Public: anyone may book. The database applies every rule and limit. */
export async function bookTickets(slug: string, _: FormState, formData: FormData): Promise<FormState> {
  const input = parseForm(bookingSchema, formData);
  if (!input.data) return input.state;
  const values = formValues(formData);
  const admin = createAdminClient();
  if (!admin) {
    console.error("Booking is off: set SUPABASE_SECRET_KEY (see .env.example).");
    return { error: "Booking is not set up yet. Please try again later.", values };
  }

  // The secret link: only its hash is stored.
  const link = newInviteToken();
  const forwarded = (await headers()).get("x-forwarded-for");
  const result = await service.register(admin.db, slug, input.data, { tokenHash: link.hash, clientHash: clientHash(forwarded, admin.secret) });
  if (!result.ok) return { error: bookingMessage(result.error), values };

  const sent = await emailTicket(input.data.email, link.token);
  revalidatePath("/", "layout");
  redirect(`/t/${link.token}?new=${sent ? "sent" : "unsent"}`);
}

/** The signed-in person's database client, or null if their role does not allow `permission`. */
async function authorise(permission: Permission) {
  const viewer = await requireMembership();
  return can(viewer.membership.role, permission) ? await createClient() : null;
}

function finish(result: { ok: true } | { ok: false; error: Parameters<typeof doorMessage>[0] }, message: string): FormState {
  if (!result.ok) return { error: doorMessage(result.error) };
  revalidatePath("/", "layout");
  return { message };
}

export async function cancelOrder(orderId: string): Promise<FormState> {
  const db = await authorise("orders:cancel");
  if (!db) return { error: doorMessage("not_allowed") };
  return finish(await service.cancelOrder(db, orderId), "Registration cancelled.");
}

export async function setPaid(orderId: string, paid: boolean): Promise<FormState> {
  const db = await authorise(paid ? "orders:mark-paid" : "orders:undo-paid");
  if (!db) return { error: doorMessage("not_allowed") };
  return finish(await service.setPaid(db, orderId, paid), paid ? "Marked as paid." : "Marked as not paid.");
}

export async function importGuests(eventId: string, _: FormState, formData: FormData): Promise<FormState> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a CSV file first." };
  if (file.size > maxCsvBytes) return { error: "That file is too large." };
  const db = await authorise("attendees:import");
  if (!db) return { error: doorMessage("not_allowed") };
  // Only the caller's own events come back, with the ticket names to match against.
  const found = await getEvent(db, eventId);
  if (!found) return { error: doorMessage("not_allowed") };
  const csv = readGuestCsv(await file.text(), found.tickets);
  if (!csv.ok) return { error: csv.error };
  const result = await service.importGuests(db, eventId, csv.rows);
  return finish(result, result.ok ? `Imported ${result.data} guest${result.data === 1 ? "" : "s"}.` : "");
}

export async function checkIn(eventId: string, who: { code?: string; guest?: string; allowUnpaid?: boolean }): Promise<{ data?: CheckInResult; error?: string }> {
  const db = await authorise("attendees:check-in");
  if (!db) return { error: doorMessage("not_allowed") };
  // Arguments come from the browser: keep only what is expected.
  const result = await service.checkIn(db, String(eventId), {
    code: typeof who.code === "string" ? who.code.trim().toLowerCase().slice(0, 64) : undefined,
    guest: typeof who.guest === "string" ? who.guest : undefined,
    allowUnpaid: who.allowUnpaid === true,
  });
  if (!result.ok) return { error: doorMessage(result.error) };
  if (result.data.result === "ok") revalidatePath("/", "layout");
  return { data: result.data };
}
