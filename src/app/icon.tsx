import { ImageResponse } from "next/og";
import { PlaneMark } from "@/lib/brand-image";

// Browser tab icon (placeholder: see src/lib/brand-image.tsx).
export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(<PlaneMark size={64} radius={14} />, size);
}
