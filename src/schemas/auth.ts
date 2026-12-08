// Server-side validation for auth, organisation and team forms.
import { z } from "zod";
import { roles } from "@/lib/auth/permissions";

const email = z.string().trim().toLowerCase().max(320).pipe(z.email("Enter a valid email."));
const name = (message: string) => z.string().trim().min(1, message).max(120, "Use 120 characters or fewer.");
// 72 is the most the password hash reads.
export const password = z.string().min(8, "Use at least 8 characters.").max(72, "Use 72 characters or fewer.");

export const signInSchema = z.object({ email, password: z.string().min(1, "Enter your password.") });

export const signUpSchema = z.object({
  name: name("Enter your name."),
  organization: name("Enter your organisation.").optional(),
  email,
  password,
});

export const emailSchema = z.object({ email });
export const passwordSchema = z.object({ password });
export const createOrganizationSchema = z.object({ organization: name("Enter your organisation.") });

export const organizationSchema = z.object({
  name: name("Enter the organisation name."),
  contactEmail: z.union([z.literal(""), email]),
  currency: z.enum(["INR", "USD", "EUR"]),
});

export const inviteSchema = z.object({ email, role: z.enum(roles) });
export const memberSchema = z.object({ userId: z.uuid(), role: z.enum(roles) });
export const idSchema = z.uuid();
