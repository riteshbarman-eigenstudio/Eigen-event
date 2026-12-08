"use client";

import { useActionState, useState } from "react";
import { FormMessage } from "@/components/sections/shared/form-message";
import { useAuth } from "@/context/auth-context";
import { useEvent } from "@/context/event-context";
import { can } from "@/lib/auth/permissions";
import { updateEvent } from "@/lib/events/actions";
import { categories, formats, languages, timeZones, toOptions, visibilities } from "@/lib/events/options";
import { utcToZoned } from "@/lib/events/time";
import { siteUrl } from "@/lib/site";
import { Card, CardBody, CardHeader } from "@/vendor/untitledui/application/card";
import { Button } from "@/vendor/untitledui/base/button";
import { Input } from "@/vendor/untitledui/base/input";
import { Select } from "@/vendor/untitledui/base/select";
import { Textarea } from "@/vendor/untitledui/base/textarea";

export function SettingsForm() {
  const e = useEvent();
  const canEdit = can(useAuth().role, "events:edit");
  const [state, action, pending] = useActionState(updateEvent.bind(null, e.id), {});
  // React clears a form after its action; a new key puts the returned or saved values back.
  const [version, setVersion] = useState({ state, count: 0 });
  if (version.state !== state) setVersion({ state, count: version.count + 1 });

  const start = utcToZoned(e.startsAt, e.timezone);
  const end = utcToZoned(e.endsAt, e.timezone);
  const saved: Record<string, string> = {
    name: e.name,
    summary: e.tagline,
    description: e.description,
    category: e.category,
    language: e.language,
    tags: e.tags.join(", "),
    format: e.format,
    venue: e.city,
    date: start.date,
    time: start.time,
    endDate: end.date,
    endTime: end.time,
    timezone: e.timezone,
    capacity: String(e.capacity),
    visibility: e.visibility,
    slug: e.slug,
  };
  const field = (name: string) => ({ name, defaultValue: state.values?.[name] ?? saved[name], error: state.fieldErrors?.[name] });
  const choice = (name: string) => ({ name, defaultValue: state.values?.[name] ?? saved[name] });
  const zones = timeZones.includes(e.timezone) ? timeZones : [e.timezone, ...timeZones];

  return (
    <form noValidate action={action} className="flex max-w-3xl flex-col gap-6">
      <fieldset key={version.count} disabled={!canEdit || pending} className="flex min-w-0 flex-col gap-6">
        <Card>
          <CardHeader title="Event details" />
          <CardBody className="flex flex-col gap-5">
            <Input {...field("name")} label="Event name" />
            <Textarea {...field("summary")} label="Short description" hint="Shown under the name and in link previews." />
            <Textarea {...field("description")} label="About the event" rows={8} />
            <div className="grid gap-5 sm:grid-cols-2">
              <Select {...choice("category")} label="Category" options={[{ value: "", label: "No category" }, ...toOptions(categories)]} />
              <Select {...choice("language")} label="Language" options={toOptions(languages)} />
            </div>
            <Input {...field("tags")} label="Tags" hint="Separate with commas." />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Date and place" />
          <CardBody className="flex flex-col gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Input {...field("date")} type="date" label="Start date" />
              <Input {...field("time")} type="time" label="Start time" />
              <Input {...field("endDate")} type="date" label="End date" />
              <Input {...field("endTime")} type="time" label="End time" />
            </div>
            <Select {...choice("timezone")} label="Time zone" options={zones.map((z) => ({ value: z, label: z.replace("_", " ") }))} />
            <div className="grid gap-5 sm:grid-cols-2">
              <Select {...choice("format")} label="Format" options={toOptions(formats)} />
              <Input {...field("venue")} label="Venue or city" />
            </div>
            <Input {...field("capacity")} type="number" min={1} label="Total capacity" />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Event page" />
          <CardBody className="flex flex-col gap-5">
            <Input {...field("slug")} label="Event page address" hint={`${siteUrl}/e/${e.slug}. Changing it breaks links you have already shared.`} />
            <Select {...choice("visibility")} label="Visibility" options={toOptions(visibilities)} />
          </CardBody>
        </Card>
      </fieldset>
      <FormMessage state={state} />
      {canEdit ? (
        <div className="flex justify-end gap-3">
          <Button type="reset" color="secondary" disabled={pending}>
            Undo changes
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving..." : "Save changes"}
          </Button>
        </div>
      ) : (
        <p className="text-sm text-gray-600">Your role can view these settings but not change them.</p>
      )}
    </form>
  );
}
