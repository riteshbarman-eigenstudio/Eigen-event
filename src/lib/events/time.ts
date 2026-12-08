// Events are entered and shown in their own time zone, and stored in UTC.

export function isTimeZone(zone: string) {
  if (!zone) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** The wall-clock time in `zone` at a UTC instant. */
export function utcToZoned(iso: string, zone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

function offsetAt(instant: number, zone: string) {
  const { date, time } = utcToZoned(new Date(instant).toISOString(), zone);
  return Date.parse(`${date}T${time}:00Z`) - instant;
}

/** "2027-03-14", "09:00" in `zone` -> ISO instant. */
export function zonedToUtc(date: string, time: string, zone: string) {
  const wall = Date.parse(`${date}T${time}:00Z`);
  // Try the offset at the naive instant, then correct it if that landed across a clock change.
  const first = wall - offsetAt(wall, zone);
  return new Date(wall - offsetAt(first, zone)).toISOString();
}

export function formatEventDate(iso: string, zone: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: zone });
}

/** "Sun, 14 Mar 2027, 09:00 to 17:00 IST", or both dates when the event spans days. */
export function formatEventRange(startsAt: string, endsAt: string, zone: string) {
  const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: zone });
  const clock = (iso: string) => utcToZoned(iso, zone).time;
  const name = new Intl.DateTimeFormat("en-IN", { timeZone: zone, timeZoneName: "short" }).formatToParts(new Date(startsAt)).find((p) => p.type === "timeZoneName")?.value ?? zone;
  return day(startsAt) === day(endsAt)
    ? `${day(startsAt)}, ${clock(startsAt)} to ${clock(endsAt)} ${name}`
    : `${day(startsAt)}, ${clock(startsAt)} to ${day(endsAt)}, ${clock(endsAt)} ${name}`;
}
