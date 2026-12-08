"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { formValues, parseForm, type FormState } from "@/lib/auth/form-state";
import { can, type Permission } from "@/lib/auth/permissions";
import { requireMembership } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createEventSchema, eventDetailsSchema, ticketSchema } from "@/schemas/event";
import { maxImageBytes } from "./image";
import { eventError } from "./messages";
import * as service from "./service";

/** The caller's database client and organisation, or null if their role does not allow `permission`. */
async function authorise(permission: Permission) {
  const viewer = await requireMembership();
  if (!can(viewer.membership.role, permission)) return null;
  return { db: await createClient(), organization: viewer.membership.organization };
}

function finish(result: service.Result, message: string, values?: Record<string, string>): FormState {
  if (!result.ok) return eventError(result.error, values);
  revalidatePath("/", "layout");
  return { message };
}

export async function createEvent(_: FormState, formData: FormData): Promise<FormState> {
  const input = parseForm(createEventSchema, formData);
  if (!input.data) return input.state;
  const session = await authorise("events:edit");
  if (!session) return eventError("not_allowed");
  const result = await service.createEvent(session.db, session.organization.id, input.data);
  if (!result.ok) return eventError(result.error, formValues(formData));
  revalidatePath("/", "layout");
  redirect(`/events/${result.data}`);
}

export async function updateEvent(eventId: string, _: FormState, formData: FormData): Promise<FormState> {
  const input = parseForm(eventDetailsSchema, formData);
  if (!input.data) return input.state;
  const session = await authorise("events:edit");
  if (!session) return eventError("not_allowed");
  return finish(await service.updateEvent(session.db, eventId, input.data), "Saved.", formValues(formData));
}

export async function setPublished(eventId: string, published: boolean): Promise<FormState> {
  const session = await authorise("events:edit");
  if (!session) return eventError("not_allowed");
  return finish(await service.setPublished(session.db, eventId, published), published ? "Published." : "Moved back to draft.");
}

/** Adds a ticket type, or changes one when `ticketId` is given. */
export async function saveTicket(eventId: string, ticketId: string | null, _: FormState, formData: FormData): Promise<FormState> {
  const input = parseForm(ticketSchema, formData);
  if (!input.data) return input.state;
  const session = await authorise("events:edit");
  if (!session) return eventError("not_allowed");
  const result = ticketId
    ? await service.updateTicket(session.db, ticketId, input.data)
    : await service.addTicket(session.db, eventId, session.organization.currency, input.data);
  return finish(result, "Ticket saved.", formValues(formData));
}

export async function deleteTicket(ticketId: string): Promise<FormState> {
  const session = await authorise("events:delete");
  if (!session) return eventError("not_allowed");
  return finish(await service.deleteTicket(session.db, ticketId), "Ticket removed.");
}

export async function uploadThumbnail(eventId: string, _: FormState, formData: FormData): Promise<FormState> {
  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose an image first." };
  if (file.size > maxImageBytes) return eventError("too_large");
  const session = await authorise("events:edit");
  if (!session) return eventError("not_allowed");
  return finish(await service.setThumbnail(session.db, eventId, new Uint8Array(await file.arrayBuffer())), "Image saved.");
}

export async function removeThumbnail(eventId: string): Promise<FormState> {
  const session = await authorise("events:edit");
  if (!session) return eventError("not_allowed");
  return finish(await service.removeThumbnail(session.db, eventId), "Image removed.");
}
