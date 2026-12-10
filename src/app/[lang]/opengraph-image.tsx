import { ImageResponse } from "next/og";
import { GREEN, NAVY, PlaneMark } from "@/lib/brand-image";
import { site } from "@/lib/site";

// The picture shown when a link to the site is shared on WhatsApp, Facebook…
// (placeholder: see src/lib/brand-image.tsx).
export const alt = site.name;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 90,
          background: "white",
          borderBottom: `24px solid ${GREEN}`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
          <PlaneMark size={170} radius={36} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 120, fontWeight: 800, color: NAVY, lineHeight: 1 }}>MNN</div>
            <div style={{ fontSize: 40, color: GREEN, letterSpacing: 8, marginTop: 12 }}>FORWARDING CARGO</div>
          </div>
        </div>
        <div style={{ fontSize: 44, color: "#13203a", marginTop: 70 }}>Air and sea cargo, to and from Tanzania</div>
        <div style={{ fontSize: 30, color: "#5b6780", marginTop: 14 }}>{`Dar es Salaam · ${site.phoneDisplay}`}</div>
      </div>
    ),
    size,
  );
}
