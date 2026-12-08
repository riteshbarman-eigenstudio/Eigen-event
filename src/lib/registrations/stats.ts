const week = 7 * 864e5;

/** Bookings per week for the last 12 weeks, oldest first. */
export function weeklyCounts(bookedAt: string[], now = new Date()) {
  const weeks = Array<number>(12).fill(0);
  for (const at of bookedAt) {
    // The database and app clocks can differ by a moment.
    const ago = Math.max(0, Math.floor((now.getTime() - new Date(at).getTime()) / week));
    if (ago < 12) weeks[11 - ago] += 1;
  }
  return weeks;
}
