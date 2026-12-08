import type { FormState } from "@/lib/auth/form-state";
import type { EventError } from "./service";

const messages: Record<EventError, string> = {
  slug_taken: "That page address is taken. Try another.",
  not_allowed: "Your role does not allow that.",
  needs_ticket: "A published event needs at least one ticket type.",
  below_booked: "That is fewer places than are already booked.",
  ticket_in_use: "This ticket type has bookings, so it cannot be removed.",
  bad_image: "Use a PNG or JPEG image.",
  too_large: "Use an image of 2 MB or less.",
  failed: "Could not save. Try again.",
};

export function eventError(error: EventError, values?: Record<string, string>): FormState {
  return {
    error: messages[error],
    fieldErrors: error === "slug_taken" ? { slug: messages[error] } : undefined,
    values,
  };
}
