import { describe, expect, it } from "vitest";
import { detectImage, imageDataUrl } from "./image";

describe("detectImage", () => {
  it("recognises PNG and JPEG by their contents", () => {
    expect(detectImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]))).toEqual({ extension: "png", type: "image/png" });
    expect(detectImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0]))).toEqual({ extension: "jpg", type: "image/jpeg" });
  });

  it("refuses other files, whatever they are called", () => {
    expect(detectImage(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(detectImage(new TextEncoder().encode("GIF89a"))).toBeNull();
    expect(detectImage(new Uint8Array())).toBeNull();
  });
});

describe("imageDataUrl", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const answer = (body: BodyInit, status = 200) => async () => new Response(body, { status });

  it("inlines the file, so the share card renderer need not fetch it", async () => {
    expect(await imageDataUrl("http://127.0.0.1/a.png", answer(png))).toBe(`data:image/png;base64,${Buffer.from(png).toString("base64")}`);
  });

  it("gives nothing for a missing file, a non-image or a failed request", async () => {
    expect(await imageDataUrl("u", answer("gone", 404))).toBeUndefined();
    expect(await imageDataUrl("u", answer("<html>"))).toBeUndefined();
    expect(await imageDataUrl("u", async () => Promise.reject(new Error("offline")))).toBeUndefined();
  });
});
