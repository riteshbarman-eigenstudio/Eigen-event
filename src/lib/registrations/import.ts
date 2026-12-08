// Reads a guest list CSV. All rows must be good, or nothing is imported.
import { z } from "zod";
import { parseCsv } from "@/lib/csv";

export const maxImportRows = 500;

const row = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().max(320).pipe(z.email()),
  company: z.string().trim().max(120),
  ticket_type_id: z.string().min(1),
});

export type GuestRow = z.output<typeof row>;

export function readGuestCsv(text: string, tickets: { id: string; name: string }[]): { ok: true; rows: GuestRow[] } | { ok: false; error: string } {
  const [head = [], ...lines] = parseCsv(text);
  const column = (title: string) => head.findIndex((h) => h.trim().toLowerCase() === title);
  const at = { name: column("name"), email: column("email"), company: column("company"), ticket: column("ticket") };
  if (at.name < 0 || at.email < 0) return { ok: false, error: "The CSV needs name and email columns. Download the sample to see the format." };
  if (lines.length === 0) return { ok: false, error: "The file has no guests in it." };
  if (lines.length > maxImportRows) return { ok: false, error: `Import up to ${maxImportRows} guests at a time.` };

  const rows: GuestRow[] = [];
  const wrong: number[] = [];
  lines.forEach((cells, i) => {
    const wanted = (cells[at.ticket] ?? "").trim().toLowerCase();
    const ticket = wanted ? tickets.find((t) => t.name.trim().toLowerCase() === wanted) : tickets.length === 1 ? tickets[0] : undefined;
    const parsed = row.safeParse({ name: cells[at.name] ?? "", email: cells[at.email] ?? "", company: cells[at.company] ?? "", ticket_type_id: ticket?.id ?? "" });
    if (parsed.success) rows.push(parsed.data);
    else wrong.push(i + 2); // counting the header row
  });
  if (wrong.length === 0) return { ok: true, rows };
  const listed = wrong.slice(0, 10).join(", ") + (wrong.length > 10 ? ` and ${wrong.length - 10} more` : "");
  return { ok: false, error: `Nothing was imported. Check ${wrong.length === 1 ? "row" : "rows"} ${listed}: each needs a name, a valid email and one of this event's ticket names.` };
}
