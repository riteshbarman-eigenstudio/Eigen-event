import type { BookingError } from "./service";

const booking: Record<BookingError, string> = {
  closed: "Booking for this event is closed.",
  sold_out: "There are not that many places left. Reload the page to see what is available.",
  email_limit: "That email address has reached the limit of 10 tickets for this event.",
  too_many: "Too many bookings from your network just now. Try again in a few minutes.",
  invalid: "Check your ticket choice and try again.",
  failed: "The booking did not go through. Try again.",
};

const door = {
  not_allowed: "Your role does not allow that.",
  sold_out: "Nothing was imported: there are not enough places left for this list.",
  invalid: "Nothing was imported: a row did not match this event.",
  failed: "That did not work. Try again.",
};

export const bookingMessage = (error: BookingError) => booking[error];
export const doorMessage = (error: keyof typeof door) => door[error];
