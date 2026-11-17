import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon for iOS, matching app/icon.svg (Safari ignores SVG icons there). */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#09090b", position: "relative" }}>
        <div style={{ position: "absolute", left: 67, top: 45, width: 14, height: 90, borderRadius: 7, background: "#fafafa" }} />
        <div style={{ position: "absolute", left: 67, top: 121, width: 54, height: 14, borderRadius: 7, background: "#fafafa" }} />
        <div style={{ position: "absolute", left: 113, top: 45, width: 22, height: 22, borderRadius: 11, background: "#ff5a1f" }} />
      </div>
    ),
    size,
  );
}
