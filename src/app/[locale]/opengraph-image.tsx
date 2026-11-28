import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Max Custom Acrylics — Custom Acrylic Solutions";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Site-wide social preview image.
 *
 * Generated at request time rather than shipped as a static file: the previous
 * og:image was an SVG, which Facebook, Twitter/X, LinkedIn, Slack and WhatsApp
 * all refuse to render — so every shared link had no preview picture.
 *
 * Laid out with flexbox only. Satori has limited support for absolute
 * positioning and `gap`, so the composition is built as two flex rows.
 */
export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #0F2744 0%, #1a3a5c 55%, #0b1c30 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        {/* Row 1 — headline on the left, acrylic sheet motif on the right */}
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "flex-start",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              maxWidth: 660,
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: 56,
                fontWeight: 700,
                lineHeight: 1.15,
                letterSpacing: "-0.02em",
              }}
            >
              Custom Acrylic Solutions
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 22,
                fontSize: 25,
                color: "#7dd3fc",
              }}
            >
              Small batch · From 1 piece · Prototype in 7 days
            </div>
          </div>

          {/* Acrylic sheet motif */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: 300,
              height: 340,
              border: "6px solid rgba(125, 211, 252, 0.75)",
              borderRadius: 20,
            }}
          >
            <div
              style={{
                display: "flex",
                height: 6,
                width: "100%",
                marginTop: 44,
                background: "rgba(125, 211, 252, 0.75)",
              }}
            />
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                justifyContent: "flex-end",
                paddingLeft: 30,
                paddingBottom: 26,
              }}
            >
              <div
                style={{
                  display: "flex",
                  width: 150,
                  height: 4,
                  background: "rgba(125, 211, 252, 0.4)",
                }}
              />
            </div>
          </div>
        </div>

        {/* Row 2 — brand and URL */}
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "flex-end",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                display: "flex",
                fontSize: 28,
                fontWeight: 700,
                letterSpacing: "0.06em",
              }}
            >
              MAX CUSTOM ACRYLICS
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 8,
                fontSize: 20,
                color: "#94a3b8",
              }}
            >
              maxcustomacrylics.com
            </div>
          </div>
          <div
            style={{
              display: "flex",
              width: 120,
              height: 6,
              borderRadius: 3,
              background: "#7dd3fc",
            }}
          />
        </div>
      </div>
    ),
    { ...size }
  );
}
