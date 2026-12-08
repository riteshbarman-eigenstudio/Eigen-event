"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createOrganizationSchema, emailSchema, passwordSchema, signInSchema, signUpSchema } from "@/schemas/auth";
import { formValues, parseForm, type FormState } from "./form-state";
import { safeRedirect } from "./redirect";

export async function signIn(_: FormState, formData: FormData): Promise<FormState> {
  const input = parseForm(signInSchema, formData);
  if (!input.data) return input.state;
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(input.data);
  if (error) {
    return {
      error: error.code === "email_not_confirmed" ? "Confirm your email first. Check your inbox for the link." : "Email or password is incorrect.",
      values: formValues(formData),
    };
  }
  redirect(safeRedirect(formData.get("next")));
}

export async function signUp(_: FormState, formData: FormData): Promise<FormState> {
  const next = safeRedirect(formData.get("next"), "");
  const invited = next.startsWith("/invite/");
  const input = parseForm(invited ? signUpSchema : signUpSchema.required({ organization: true }), formData);
  if (!input.data) return input.state;
  const { email, password, name, organization } = input.data;
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    // Read after email confirmation. Editable by the user, so never used to grant access.
    options: { data: { full_name: name, organization_name: invited ? "" : organization, next: invited ? next : "" } },
  });
  if (error) return { error: "Could not create the account. Wait a minute and try again.", values: formValues(formData) };
  // Same answer for a new and an existing address, so accounts cannot be discovered.
  return { message: `Check ${email} for a link to confirm your account.` };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}

export async function requestPasswordReset(_: FormState, formData: FormData): Promise<FormState> {
  const input = parseForm(emailSchema, formData);
  if (!input.data) return input.state;
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(input.data.email);
  return { message: "If that email has an account, a reset link is on its way." };
}

export async function updatePassword(_: FormState, formData: FormData): Promise<FormState> {
  const input = parseForm(passwordSchema, formData);
  if (!input.data) return input.state;
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: input.data.password });
  if (error) {
    return { error: error.code === "same_password" ? "Choose a password you have not used here." : "Could not change the password. Request a new link." };
  }
  redirect("/dashboard");
}

export async function createOrganization(_: FormState, formData: FormData): Promise<FormState> {
  const input = parseForm(createOrganizationSchema, formData);
  if (!input.data) return input.state;
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_organization", { org_name: input.data.organization });
  if (error && !error.message.includes("already_in_organization")) {
    return { error: "Could not create the organisation. Try again.", values: formValues(formData) };
  }
  redirect("/dashboard");
}

export async function acceptInvitation(_: FormState, formData: FormData): Promise<FormState> {
  const token = String(formData.get("token") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("accept_invitation", { token });
  if (error) {
    return {
      error: error.message.includes("already_in_organization")
        ? "You already belong to an organisation. Each account can belong to one."
        : "This invite does not work. It may have expired, been used, or been sent to a different email.",
    };
  }
  redirect("/dashboard");
}
