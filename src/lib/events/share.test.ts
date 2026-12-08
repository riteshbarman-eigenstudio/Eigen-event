import { describe, expect, it } from "vitest";
import { shareLinks } from "./share";

describe("shareLinks", () => {
  it("encodes the address and title for each network", () => {
    const links = shareLinks("https://example.com/e/a?x=1&y=2", "Rock & Roll #1");
    const encoded = "https%3A%2F%2Fexample.com%2Fe%2Fa%3Fx%3D1%26y%3D2";
    expect(links.map((l) => l.label)).toEqual(["LinkedIn", "WhatsApp", "Facebook"]);
    expect(links[0].href).toBe(`https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`);
    expect(links[1].href).toBe(`https://wa.me/?text=Rock%20%26%20Roll%20%231%20${encoded}`);
    expect(links[2].href).toBe(`https://www.facebook.com/sharer/sharer.php?u=${encoded}`);
  });
});
