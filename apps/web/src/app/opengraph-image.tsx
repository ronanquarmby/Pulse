import { readFileSync } from "node:fs";
import { join } from "node:path";

import { ImageResponse } from "next/og";

export const alt =
  "Mirevana. AI content for your Facebook Page. You approve a post before it is scheduled or published.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  const logo = readFileSync(join(process.cwd(), "public", "mirevana-logo.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          flexDirection: "column",
          justifyContent: "center",
          background: "#FCFAFB",
          color: "#1B1720",
          padding: "72px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <img alt="" height={96} src={logoSrc} width={96} />
          <div style={{ display: "flex", color: "#398FD1", fontSize: 36, fontWeight: 700 }}>Mirevana</div>
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 20,
            fontSize: 68,
            fontWeight: 800,
            letterSpacing: -1.5,
            lineHeight: 1.05,
          }}
        >
          AI content for your Facebook Page
        </div>
        <div style={{ display: "flex", marginTop: 28, color: "#716A75", fontSize: 28, fontWeight: 500 }}>
          You approve a post before it is scheduled or published.
        </div>
      </div>
    ),
    { ...size },
  );
}
