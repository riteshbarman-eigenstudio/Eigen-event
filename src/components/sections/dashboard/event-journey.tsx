"use client";

import { ArrowLeft, ArrowRight, Check } from "@untitledui/icons";
import { useState } from "react";
import type { EventWithTickets } from "@/lib/events/types";
import { useStore, withStats } from "@/lib/store";
import { Card, CardBody, CardHeader } from "@/vendor/untitledui/application/card";
import { Badge } from "@/vendor/untitledui/base/badge";
import { Button } from "@/vendor/untitledui/base/button";
import { ProgressBar } from "@/vendor/untitledui/base/progress-bar";
import { Select } from "@/vendor/untitledui/base/select";
import { cx } from "@/vendor/untitledui/utils/cx";
import { percent } from "@/lib/utils/format";
import { JourneyMap } from "./journey-map";
import { useJourneySteps } from "./journey-steps";

/** Dashboard body: event picker, 3D journey map, step trail and details of the selected step. */
export function EventJourney({ events: saved, canEdit }: { events: EventWithTickets[]; canEdit: boolean }) {
  const store = useStore();
  const events = saved.map((e) => ({ ...e, event: withStats(e.event, store) }));
  const [eventId, setEventId] = useState<string>();
  const [picked, setPicked] = useState<number>();
  const chosen = events.find((e) => e.event.id === eventId) ?? events[0];
  const event = chosen?.event;
  const steps = useJourneySteps(event, chosen?.tickets.length ?? 0);

  const current = steps.findIndex((s) => !s.done);
  const selected = picked ?? (current === -1 ? steps.length - 1 : current);
  const step = steps[selected];
  const done = steps.filter((s) => s.done).length;
  const locked = !event && step.id !== "create";

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 p-4">
            {event ? (
              <Select
                name="journey-event"
                aria-label="Event"
                className="w-full max-w-xs"
                value={event.id}
                onChange={(e) => {
                  setEventId(e.target.value);
                  setPicked(undefined);
                }}
                options={events.map((e) => ({ value: e.event.id, label: e.event.name }))}
              />
            ) : (
              <p className="text-sm text-gray-600">{canEdit ? "Create your first event to start colouring in the map." : "Your organization has no events yet."}</p>
            )}
            <div className="flex w-48 flex-col gap-1">
              <p className="text-sm font-medium text-gray-700">
                {done} of {steps.length} steps done
              </p>
              <ProgressBar value={percent(done, steps.length)} />
            </div>
          </div>
          <JourneyMap steps={steps} selected={selected} onSelect={setPicked} />
        </Card>

        <Card>
          <CardHeader title="Event journey" description={`Step ${selected + 1} of ${steps.length}`} />
          <CardBody className="overflow-x-auto">
            <ol className="flex min-w-xl">
              {steps.map((s, i) => (
                <li key={s.id} className="relative flex flex-1 justify-center">
                  {i > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute top-4 right-1/2 w-full border-t-2 border-dotted border-gray-300"
                      style={s.done && steps[i - 1].done ? { borderColor: s.color } : undefined}
                    />
                  )}
                  <button type="button" onClick={() => setPicked(i)} aria-current={i === selected ? "step" : undefined} className="relative z-1 flex cursor-pointer flex-col items-center gap-2 rounded-md px-1">
                    <span
                      className={cx(
                        "flex size-8 items-center justify-center rounded-full border text-sm font-semibold",
                        s.done ? "border-gray-900 text-white" : "border-gray-300 bg-white text-gray-500",
                        i === selected && "ring-4 ring-gray-200",
                      )}
                      style={s.done ? { backgroundColor: s.color } : undefined}
                    >
                      {s.done ? <Check className="size-4" /> : i + 1}
                    </span>
                    <span className={cx("text-xs", i === selected ? "font-semibold text-gray-900" : "text-gray-500")}>{s.short}</span>
                  </button>
                </li>
              ))}
            </ol>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardBody className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-gray-500">
              Step {selected + 1} / {steps.length}
            </p>
            {step.done ? <Badge color="success">Completed</Badge> : <Badge>{selected === current ? "Next up" : "Not started"}</Badge>}
          </div>
          <h2 className="text-h3 font-semibold text-gray-900">{step.title}</h2>
          <p className="text-sm text-gray-600">{step.description}</p>
          <p className="rounded-md bg-gray-50 px-3 py-2 text-sm font-medium text-gray-700">{step.detail}</p>
          {!event && !canEdit ? null : locked ? (
            <Button href="/events/new">Create an event first</Button>
          ) : (
            <Button href={step.href}>{canEdit ? step.action : "Open"}</Button>
          )}
          <div className="flex justify-between gap-3 border-t border-gray-200 pt-4">
            <Button color="secondary" size="sm" iconLeading={ArrowLeft} disabled={selected === 0} onClick={() => setPicked(selected - 1)}>
              Back
            </Button>
            <Button color="secondary" size="sm" iconTrailing={ArrowRight} disabled={selected === steps.length - 1} onClick={() => setPicked(selected + 1)}>
              Next
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
