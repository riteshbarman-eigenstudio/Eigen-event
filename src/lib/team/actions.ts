"use server";

import { revalidatePath } from "next/cache";
import { formValues, parseForm, type FormState } from "@/lib/auth/form-state";
import { newInviteToken } from "@/lib/auth/invite-token";
import { can, type Permission } from "@/lib/auth/permissions";
import { requireMembership } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { idSchema, inviteSchema, memberSchema, organizationSchema } from "@/schemas/auth";

const refused: FormState = { error: "Only an owner can do that." };

/** The signed-in person's organisation, or null if their role does not allow `permission`. */
async function authorise(permission: Permission) {
  const viewer = await requireMembership();
  if (!can(viewer.membership.role, permission)) return null;
  return { organizationId: viewer.membership.organization.id, supabase: await createClient() };
}

function memberError(message: string): FormState {
  return { error: message.includes("last_owner") ? "An organisation needs at least one owner." : "Could not save the change. Try again." };
}

export async function updateOrganization(_: FormState, formData: FormData): Promise<FormState> {
  const input = parseForm(organizationSchema, formData);
  if (!input.data) return input.state;
  const session = await authorise("organization:edit");
  if (!session) return refused;
  const { name, contactEmail, currency } = input.data;
  const { data, error } = await session.supabase
    .from("organizations")
    .update({ name, contact_email: contactEmail || null, currency })
    .eq("id", session.organizationId)
    .select("id");
  if (error || !data.length) return { error: "Could not save the change. Try again.", values: formValues(formData) };
  revalidatePath("/", "layout");
  return { message: "Saved." };
}

export async function inviteMember(_: FormState, formData: FormData): Promise<FormState> {
  const input = parseForm(inviteSchema, formData);
  if (!input.data) return input.state;
  const session = await authorise("members:manage");
  if (!session) return refused;
  const { email, role } = input.data;
  const { token, hash } = newInviteToken();
  // A new link replaces any earlier unused one for the same person.
  await session.supabase.from("invitations").delete().eq("organization_id", session.organizationId).eq("email", email).is("accepted_at", null);
  const { error } = await session.supabase.from("invitations").insert({ organization_id: session.organizationId, email, role, token_hash: hash });
  if (error) return { error: "Could not create the invite. Try again.", values: formValues(formData) };
  revalidatePath("/team");
  return { message: `Send this link to ${email}. It works once, for 7 days, and is not shown again.`, link: `/invite/${token}` };
}

export async function revokeInvitation(_: FormState, formData: FormData): Promise<FormState> {
  const id = idSchema.safeParse(formData.get("id"));
  const session = await authorise("members:manage");
  if (!session || !id.success) return refused;
  const { error } = await session.supabase.from("invitations").delete().eq("id", id.data);
  if (error) return memberError(error.message);
  revalidatePath("/team");
  return {};
}

export async function changeRole(_: FormState, formData: FormData): Promise<FormState> {
  const input = parseForm(memberSchema, formData);
  const session = await authorise("members:manage");
  if (!session || !input.data) return refused;
  const { error } = await session.supabase
    .from("memberships")
    .update({ role: input.data.role })
    .eq("organization_id", session.organizationId)
    .eq("user_id", input.data.userId);
  if (error) return memberError(error.message);
  revalidatePath("/", "layout");
  return { message: "Role updated." };
}

export async function removeMember(_: FormState, formData: FormData): Promise<FormState> {
  const userId = idSchema.safeParse(formData.get("userId"));
  const session = await authorise("members:manage");
  if (!session || !userId.success) return refused;
  const { error } = await session.supabase.from("memberships").delete().eq("organization_id", session.organizationId).eq("user_id", userId.data);
  if (error) return memberError(error.message);
  revalidatePath("/team");
  return {};
}
