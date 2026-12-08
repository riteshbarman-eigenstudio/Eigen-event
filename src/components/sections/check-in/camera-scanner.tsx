"use client";

import { Camera01 } from "@untitledui/icons";
import jsQR from "jsqr";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { isRepeat } from "@/lib/registrations/door";
import { Button } from "@/vendor/untitledui/base/button";

/** Reads QR codes from the camera. Works where the browser has no scanner of its own. */
export function CameraScanner({ onCode, paused }: { onCode: (code: string) => void; paused: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  const [problem, setProblem] = useState("");
  const report = useEffectEvent((code: string) => {
    if (!paused) onCode(code);
  });

  useEffect(() => {
    if (!on) return;
    let stopped = false;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout>;
    let last: { code: string; at: number } | null = null;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });

    function look() {
      const view = video.current;
      if (stopped || !view || !context) return;
      if (view.videoWidth) {
        // A smaller picture is quick to search and still large enough to read.
        const scale = Math.min(1, 640 / view.videoWidth);
        canvas.width = view.videoWidth * scale;
        canvas.height = view.videoHeight * scale;
        context.drawImage(view, 0, 0, canvas.width, canvas.height);
        const found = jsQR(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
        if (found?.data && !isRepeat(found.data, last, Date.now())) {
          last = { code: found.data, at: Date.now() };
          report(found.data);
        }
      }
      timer = setTimeout(look, 200);
    }

    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("insecure");
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (stopped || !video.current) return stream.getTracks().forEach((t) => t.stop());
        video.current.srcObject = stream;
        await video.current.play();
        look();
      } catch {
        setProblem("The camera could not be opened. Allow camera access (it needs a secure https address), or type the code instead.");
        setOn(false);
      }
    }
    void start();

    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [on]);

  return (
    <div className="flex w-full flex-col gap-3">
      {on && <video ref={video} muted playsInline aria-label="Camera view" className="aspect-square w-full rounded-lg border border-gray-200 bg-gray-900 object-cover" />}
      <Button
        iconLeading={Camera01}
        color={on ? "secondary" : "primary"}
        className="w-full"
        onClick={() => {
          setProblem("");
          setOn(!on);
        }}
      >
        {on ? "Stop camera" : "Scan with camera"}
      </Button>
      {problem && (
        <p role="alert" className="text-sm text-error-600">
          {problem}
        </p>
      )}
    </div>
  );
}
