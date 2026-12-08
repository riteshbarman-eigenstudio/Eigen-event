import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };

/** Shared 1200x630 share card: logo tile, headline, supporting line. */
export function renderOg({ title, subtitle, eyebrow, image }: { title: string; subtitle: string; eyebrow?: string; image?: string }) {
  // Long names get smaller type so they stay inside the card.
  const titleSize = title.length > 40 || image ? 56 : 80;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#ffffff",
          color: "#111827",
        }}
      >
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 20,
              background: "#262a32",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 52,
              fontWeight: 700,
            }}
          >
            λ
          </div>
          <div style={{ display: "flex", fontSize: 40, letterSpacing: -1 }}>
            <span style={{ fontWeight: 300 }}>eigen</span>
            <span style={{ fontWeight: 700 }}>event</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {eyebrow && <div style={{ fontSize: 28, color: "#667085", textTransform: "uppercase", letterSpacing: 2 }}>{eyebrow}</div>}
          <div style={{ fontSize: titleSize, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>{title}</div>
          <div style={{ fontSize: 34, color: "#475467", lineHeight: 1.3 }}>{subtitle}</div>
        </div>
        </div>
        {image && <img src={image} alt="" width={480} height={630} style={{ objectFit: "cover" }} />}
      </div>
    ),
    ogSize,
  );
}
