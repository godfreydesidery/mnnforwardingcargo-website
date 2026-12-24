import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

// The picture shown when a link to the site is shared on WhatsApp, Facebook…
export const alt = site.name;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const logo = await readFile(join(process.cwd(), "public/logo.png"));
  const src = `data:image/png;base64,${logo.toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 60, padding: "0 80px", background: "white", borderBottom: "24px solid #e27b16" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered to a PNG, not a page */}
        <img src={src} width={420} height={361} alt="" />
        <div style={{ display: "flex", flexDirection: "column", width: 600 }}>
          <div style={{ fontSize: 56, fontWeight: 800, color: "#0d1219", lineHeight: 1.15 }}>Organic Farm Shop: fresh produce for order, and products to buy now</div>
          <div style={{ fontSize: 30, color: "#5b6780", marginTop: 28 }}>{`Birmingham · ${site.phoneDisplay}`}</div>
        </div>
      </div>
    ),
    size,
  );
}
