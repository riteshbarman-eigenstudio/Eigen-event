// Which step of the create form holds each field, so a server error opens the right one.
const stepFields = [
  ["name", "summary", "category", "language", "tags", "date", "time", "endDate", "endTime", "timezone"],
  ["format", "venue", "capacity"],
  ["ticketName", "price", "quantity"],
  ["slug", "visibility"],
];

/** The earliest step with an error, or -1 when there is none. */
export function stepWithError(fieldErrors: Record<string, string | undefined> = {}) {
  return stepFields.findIndex((fields) => fields.some((field) => fieldErrors[field]));
}

/** The fields shown on one step. */
export const fieldsOfStep = (step: number) => stepFields[step] ?? [];
