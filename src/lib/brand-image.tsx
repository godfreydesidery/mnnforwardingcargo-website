// Placeholder brand images (browser tab icon, phone home-screen icon, link preview),
// drawn in code until MNN has a real logo. To use real images instead, delete
// src/app/icon.tsx, src/app/apple-icon.tsx and src/app/[lang]/opengraph-image.tsx,
// and put icon.png, apple-icon.png and opengraph-image.png in their place.

export const NAVY = "#04306e";
export const GREEN = "#2c9a12";

/** The plane from the site's icons, as a white outline on a navy square. */
export function PlaneMark({ size, radius }: { size: number; radius: number }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: NAVY,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <svg
        width={size * 0.6}
        height={size * 0.6}
        viewBox="0 0 24 24"
        fill="none"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ transform: "rotate(-12deg)" }}
      >
        <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
      </svg>
    </div>
  );
}
