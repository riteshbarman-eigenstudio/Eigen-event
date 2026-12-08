import { describe, expect, it } from "vitest";
import { detectImage } from "./image";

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
