"use client";

import { Check } from "@untitledui/icons";
import { useEffect, useRef, useState } from "react";
import { cx } from "@/vendor/untitledui/utils/cx";
import { createJourneyScene, type JourneyScene, type ScreenPoint } from "./journey-scene";
import type { JourneyStep } from "./journey-steps";

/** The 3D canvas plus an HTML label under each station (the labels are the keyboard targets). */
export function JourneyMap({ steps, selected, onSelect }: { steps: JourneyStep[]; selected: number; onSelect: (i: number) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<JourneyScene | null>(null);
  const select = useRef(onSelect);
  const [labels, setLabels] = useState<ScreenPoint[]>([]);
  const [failed, setFailed] = useState(false);
  const ids = steps.map((s) => s.id).join();

  useEffect(() => {
    select.current = onSelect;
  });

  useEffect(() => {
    if (!host.current) return;
    try {
      scene.current = createJourneyScene(host.current, {
        ids: ids.split(",") as JourneyStep["id"][],
        onLayout: setLabels,
        onSelect: (i) => select.current(i),
      });
    } catch {
      setFailed(true);
    }
    return () => {
      scene.current?.dispose();
      scene.current = null;
    };
  }, [ids]);

  useEffect(() => {
    scene.current?.update(steps, selected);
  });

  if (failed) {
    return <p className="p-6 text-sm text-gray-500">The 3D map needs WebGL, which this browser has turned off. Use the step list below.</p>;
  }

  return (
    <div className="relative h-224 sm:h-136">
      <div ref={host} className="absolute inset-0 overflow-hidden" />
      {labels.map((point, i) => {
        const step = steps[i];
        return (
          <button
            key={step.id}
            type="button"
            onClick={() => onSelect(i)}
            aria-pressed={i === selected}
            aria-label={`Step ${i + 1}: ${step.title}, ${step.done ? "completed" : "not completed"}`}
            style={{ left: point.x, top: point.y + 8 }}
            className={cx(
              "absolute flex -translate-x-1/2 cursor-pointer items-center gap-1.5 rounded-full border bg-white py-1 pr-3 pl-1 text-xs font-semibold whitespace-nowrap shadow-sm",
              step.done ? "border-gray-900 text-gray-900" : "border-gray-300 text-gray-500",
              i === selected && "ring-4 ring-gray-200",
            )}
          >
            <span
              className={cx("flex size-5 items-center justify-center rounded-full", step.done ? "text-white" : "bg-gray-100")}
              style={step.done ? { backgroundColor: step.color } : undefined}
            >
              {step.done ? <Check className="size-3" /> : i + 1}
            </span>
            {step.short}
          </button>
        );
      })}
    </div>
  );
}
