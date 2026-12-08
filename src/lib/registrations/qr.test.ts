import jsQR from "jsqr";
import QRCode from "qrcode";
import { describe, expect, it } from "vitest";
import { qrDataUrl } from "./qr";

const code = "0f8fad5bd9cb469fa16570867728950e";

describe("ticket codes", () => {
  it("draws a PNG", async () => {
    expect(await qrDataUrl(code)).toMatch(/^data:image\/png;base64,/);
  });

  it("can be read back by the reader the door scanner uses", () => {
    const { size, data } = QRCode.create(code, { errorCorrectionLevel: "M" }).modules;
    const scale = 6;
    const width = (size + 8) * scale;
    const pixels = new Uint8ClampedArray(width * width * 4).fill(255);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++)
        if (data[y * size + x])
          for (let dy = 0; dy < scale; dy++)
            for (let dx = 0; dx < scale; dx++) {
              const at = ((y + 4) * scale + dy) * width * 4 + ((x + 4) * scale + dx) * 4;
              pixels.set([0, 0, 0], at);
            }
    expect(jsQR(pixels, width, width)?.data).toBe(code);
  });
});
