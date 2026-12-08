import type { FormState } from "@/lib/auth/form-state";

/** The outcome of a server action, announced to screen readers. */
export function FormMessage({ state }: { state: FormState }) {
  if (state.error) {
    return (
      <p role="alert" className="rounded-md bg-error-50 px-3 py-2 text-sm text-error-700">
        {state.error}
      </p>
    );
  }
  if (state.message) {
    return (
      <p role="status" className="rounded-md bg-success-50 px-3 py-2 text-sm text-success-700">
        {state.message}
      </p>
    );
  }
  return null;
}
