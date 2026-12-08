import type { z } from "zod";

/** What a server action sends back to its form. */
export interface FormState {
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string | undefined>;
  /** Typed values, to refill the form. Never holds passwords. */
  values?: Record<string, string>;
  /** Invite path, shown once to the owner who created it. */
  link?: string;
}

export function formValues(data: FormData) {
  return Object.fromEntries(
    [...data].filter(([key, value]) => typeof value === "string" && key !== "password" && !key.startsWith("$")),
  ) as Record<string, string>;
}

export function parseForm<T extends z.ZodType>(schema: T, data: FormData): { data: z.output<T>; state?: undefined } | { data?: undefined; state: FormState } {
  const result = schema.safeParse(Object.fromEntries(data));
  if (result.success) return { data: result.data };
  const fieldErrors: Record<string, string> = {};
  for (const issue of result.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
  return { state: { fieldErrors, values: formValues(data) } };
}
