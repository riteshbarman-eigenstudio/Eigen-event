"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState } from "react";
import { FormMessage } from "@/components/sections/shared/form-message";
import { createEvent } from "@/lib/events/actions";
import { categories, formats, languages, timeZones, toOptions, visibilities } from "@/lib/events/options";
import { slugify } from "@/lib/events/slug";
import { fieldsOfStep, stepWithError } from "@/lib/events/wizard";
import type { FormState } from "@/lib/auth/form-state";
import { siteUrl } from "@/lib/site";
import { createEventSchema } from "@/schemas/event";
import { Card, CardBody, CardHeader } from "@/vendor/untitledui/application/card";
import { Button } from "@/vendor/untitledui/base/button";
import { Input } from "@/vendor/untitledui/base/input";
import { Select } from "@/vendor/untitledui/base/select";
import { Textarea } from "@/vendor/untitledui/base/textarea";
import { cx } from "@/vendor/untitledui/utils/cx";

const steps = ["Basics", "Format", "Tickets", "Publish"];

const initial = {
  name: "",
  summary: "",
  category: "",
  language: "en",
  tags: "",
  date: "",
  time: "09:00",
  endDate: "",
  endTime: "17:00",
  timezone: "Asia/Kolkata",
  format: "in-person",
  venue: "",
  capacity: "",
  ticketName: "General admission",
  price: "",
  quantity: "",
  slug: "",
  visibility: "public",
};
type Field = keyof typeof initial;

/** The same rules the server applies, so mistakes show before the last step. */
function check(values: Record<string, string>) {
  const result = createEventSchema.safeParse({ ...values, publish: "false" });
  const errors: Record<string, string> = {};
  if (!result.success) for (const issue of result.error.issues) errors[String(issue.path[0])] ??= issue.message;
  return errors;
}

export function CreateEventForm() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [state, dispatch, pending] = useActionState(createEvent, {} as FormState);
  const [seen, setSeen] = useState(state);
  const last = step === steps.length - 1;

  // Show what the server rejected, on the step that holds it.
  if (state !== seen) {
    setSeen(state);
    setErrors(state.fieldErrors ?? {});
    const wrong = stepWithError(state.fieldErrors);
    if (wrong >= 0) setStep(wrong);
  }

  const bind = (key: Field) => ({
    name: key,
    value: f[key],
    error: errors[key],
    onChange: (e: { target: { value: string } }) => {
      const value = e.target.value;
      setF((p) => ({ ...p, [key]: value, ...(key === "date" && (!p.endDate || p.endDate < value) ? { endDate: value } : {}) }));
      setErrors((all) => ({ ...all, [key]: undefined }));
    },
  });

  /** Reports errors for steps up to `upTo`; later fields are still empty. */
  function validate(upTo: number) {
    // Cross-field checks need every field filled, so stand in for the ones not reached yet.
    const filled = { ...f };
    const standIn: Partial<typeof initial> = { venue: "-", capacity: "1000000", ticketName: "-", price: "0", quantity: "1" };
    steps.forEach((_, i) => {
      if (i > upTo) for (const key of fieldsOfStep(i)) if (key in standIn) filled[key as Field] = standIn[key as Field]!;
    });
    const found = check(filled);
    const visible = Object.fromEntries(Object.entries(found).filter(([key]) => stepWithError({ [key]: "x" }) <= upTo));
    setErrors(visible);
    const wrong = stepWithError(visible);
    if (wrong >= 0) setStep(wrong);
    return wrong < 0;
  }

  function submit(publish: boolean) {
    if (!validate(steps.length - 1)) return;
    const data = new FormData();
    for (const [key, value] of Object.entries(f)) data.set(key, value);
    data.set("publish", String(publish));
    startTransition(() => dispatch(data));
  }

  const address = slugify(f.slug || f.name);

  return (
    <Card className="mx-auto w-full max-w-3xl">
      <CardHeader title={`Step ${step + 1} of ${steps.length}: ${steps[step]}`} description="You can change everything later in event settings." />
      <div className="flex gap-2 px-6 pt-5" aria-hidden="true">
        {steps.map((s, i) => (
          <span key={s} className={cx("h-1.5 flex-1 rounded-full", i <= step ? "bg-brand-600" : "bg-gray-100")} />
        ))}
      </div>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (last) submit(true);
          else if (validate(step)) setStep(step + 1);
        }}
      >
        <CardBody className="flex flex-col gap-5">
          {step === 0 && (
            <>
              <Input {...bind("name")} label="Event name" placeholder="Eigen Summit 2027" required />
              <Textarea {...bind("summary")} label="Short description" placeholder="One or two sentences for the event page" />
              <div className="grid gap-5 sm:grid-cols-2">
                <Select {...bind("category")} label="Category" options={[{ value: "", label: "No category" }, ...toOptions(categories)]} />
                <Select {...bind("language")} label="Language" options={toOptions(languages)} />
              </div>
              <Input {...bind("tags")} label="Tags" placeholder="design, startups" hint="Optional. Separate with commas." />
              <div className="grid gap-5 sm:grid-cols-2">
                <Input {...bind("date")} type="date" label="Start date" required />
                <Input {...bind("time")} type="time" label="Start time" required />
                <Input {...bind("endDate")} type="date" label="End date" required />
                <Input {...bind("endTime")} type="time" label="End time" required />
              </div>
              <Select {...bind("timezone")} label="Time zone" options={timeZones.map((z) => ({ value: z, label: z.replace("_", " ") }))} />
            </>
          )}
          {step === 1 && (
            <>
              <Select {...bind("format")} label="Format" options={toOptions(formats)} />
              <Input {...bind("venue")} label="Venue or city" placeholder="Bengaluru International Centre" hint={f.format === "virtual" ? "Optional for virtual events." : undefined} />
              <Input {...bind("capacity")} type="number" min={1} label="Capacity" placeholder="500" />
            </>
          )}
          {step === 2 && (
            <>
              <Input {...bind("ticketName")} label="First ticket name" placeholder="General admission" />
              <div className="grid gap-5 sm:grid-cols-2">
                <Input {...bind("price")} type="number" min={0} label="Price (₹)" placeholder="499" hint="Use 0 for a free ticket." />
                <Input {...bind("quantity")} type="number" min={1} label="Quantity" placeholder="500" />
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <Input {...bind("slug")} label="Event page address" placeholder={slugify(f.name) || "eigen-summit-2027"} hint={`${siteUrl}/e/${address || "your-address"}`} />
              <Select {...bind("visibility")} label="Visibility" options={toOptions(visibilities)} />
              <dl className="grid gap-3 rounded-md bg-gray-50 p-4 text-sm sm:grid-cols-2">
                {[
                  ["Event", f.name],
                  ["When", `${f.date} ${f.time} to ${f.endDate} ${f.endTime}`],
                  ["Where", f.venue || (f.format === "virtual" ? "Online" : "-")],
                  ["Ticket", `${f.ticketName}, ${Number(f.price) > 0 ? `₹${f.price}` : "Free"} × ${f.quantity}`],
                ].map(([term, value]) => (
                  <div key={term}>
                    <dt className="text-gray-500">{term}</dt>
                    <dd className="font-medium text-gray-900">{value}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
          <FormMessage state={state} />
          <div className="flex flex-wrap justify-between gap-3 border-t border-gray-200 pt-5">
            <Button color="secondary" onClick={() => (step === 0 ? router.push("/events") : setStep(step - 1))}>
              {step === 0 ? "Cancel" : "Back"}
            </Button>
            <div className="flex flex-wrap gap-3">
              {last && (
                <Button color="secondary" onClick={() => submit(false)} disabled={pending}>
                  Save as draft
                </Button>
              )}
              <Button type="submit" disabled={pending}>
                {last ? "Publish event" : "Continue"}
              </Button>
            </div>
          </div>
        </CardBody>
      </form>
    </Card>
  );
}
