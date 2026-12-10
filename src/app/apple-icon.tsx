import { ImageResponse } from "next/og";
import { PlaneMark } from "@/lib/brand-image";

// Phone home-screen icon (placeholder: see src/lib/brand-image.tsx). iPhones round the corners themselves.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(<PlaneMark size={180} radius={0} />, size);
}
