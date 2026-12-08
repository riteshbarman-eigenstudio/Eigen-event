"use client";

import { SearchLg, Users01 } from "@untitledui/icons";
import { useActionState, useState } from "react";
import { FormMessage } from "@/components/sections/shared/form-message";
import { useAuth } from "@/context/auth-context";
import { useEvent } from "@/context/event-context";
import { downloadCsv, sampleAttendeeCsv, toCsv } from "@/lib/csv";
import { can } from "@/lib/auth/permissions";
import { importGuests } from "@/lib/registrations/actions";
import type { Guest } from "@/lib/registrations/types";
import { Card } from "@/vendor/untitledui/application/card";
import { EmptyState } from "@/vendor/untitledui/application/empty-state";
import { Table, TableCell, TableHead, TableRow } from "@/vendor/untitledui/application/table";
import { Avatar } from "@/vendor/untitledui/base/avatar";
import { Badge } from "@/vendor/untitledui/base/badge";
import { Button } from "@/vendor/untitledui/base/button";
import { Input } from "@/vendor/untitledui/base/input";

const sources = { page: "Event page", import: "CSV import" };

export function AttendeeTable({ guests }: { guests: Guest[] }) {
  const event = useEvent();
  const canImport = can(useAuth().role, "attendees:import");
  const [q, setQ] = useState("");
  const [importing, setImporting] = useState(false);
  const [state, upload, uploading] = useActionState(importGuests.bind(null, event.id), {});
  const rows = guests.filter((g) => `${g.name} ${g.email} ${g.company}`.toLowerCase().includes(q.trim().toLowerCase()));

  const exportCsv = () =>
    downloadCsv(
      `${event.slug}-attendees.csv`,
      toCsv(
        ["name", "email", "company", "ticket", "payment", "checked in", "source"],
        guests.map((g) => [g.name, g.email, g.company, g.ticket, g.payment, g.checkedInAt ? "yes" : "no", sources[g.source]]),
      ),
    );

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 px-6 py-4">
        <Input name="q" placeholder="Search attendees" icon={SearchLg} value={q} onChange={(e) => setQ(e.target.value)} className="w-full sm:w-72" aria-label="Search attendees" />
        <div className="flex gap-3">
          {canImport && (
            <Button color="secondary" size="sm" onClick={() => setImporting((v) => !v)}>
              Import CSV
            </Button>
          )}
          <Button color="secondary" size="sm" onClick={exportCsv} disabled={guests.length === 0}>
            Export CSV
          </Button>
        </div>
      </div>
      {importing && canImport && (
        <div className="flex flex-col gap-3 border-b border-gray-200 bg-gray-50 px-6 py-4">
          <p className="text-sm text-gray-700">
            Upload a CSV with the columns <span className="font-semibold">name, email, company, ticket</span>. The ticket must match one of this event&apos;s ticket names, and may be left empty if there is only one.
            Imported guests are not emailed and owe nothing. Up to 500 at a time.
          </p>
          <form action={upload} className="flex flex-wrap items-center gap-3">
            <input
              type="file"
              name="file"
              accept=".csv,text/csv"
              aria-label="Choose a CSV file"
              className="max-w-full text-sm text-gray-600 file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-gray-300 file:bg-white file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-gray-700"
            />
            <Button type="submit" size="sm" disabled={uploading}>
              {uploading ? "Importing..." : "Import"}
            </Button>
            <Button color="secondary" size="sm" onClick={() => downloadCsv("sample-attendees.csv", sampleAttendeeCsv)}>
              Download sample CSV
            </Button>
          </form>
          <FormMessage state={state} />
        </div>
      )}
      {rows.length === 0 ? (
        <EmptyState icon={Users01} title={guests.length === 0 ? "No attendees yet" : "No matches"} description={guests.length === 0 ? "People appear here once they book or you import them." : "Try a different search."} />
      ) : (
        <Table>
          <TableHead columns={["Name", "Company", "Ticket", "Status", "Source"]} />
          <tbody>
            {rows.map((g) => (
              <TableRow key={g.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar name={g.name} size="sm" />
                    <div>
                      <p className="font-medium text-gray-900">{g.name}</p>
                      <p>{g.email}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>{g.company || "-"}</TableCell>
                <TableCell>{g.ticket}</TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Badge color={g.checkedInAt ? "success" : "gray"}>{g.checkedInAt ? "Checked in" : "Registered"}</Badge>
                    {g.payment === "due" && <Badge color="warning">To pay</Badge>}
                  </div>
                </TableCell>
                <TableCell>{sources[g.source]}</TableCell>
              </TableRow>
            ))}
          </tbody>
        </Table>
      )}
    </Card>
  );
}
