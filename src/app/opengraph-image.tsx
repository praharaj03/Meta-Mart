import { ImageResponse } from "next/og";
export const alt = "MetaMart — Everyday essentials, considered.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function Image() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        background: "#090d12",
        color: "#e8edf2",
        padding: 90,
        borderBottom: "12px solid #34d399",
      }}
    >
      <div style={{ fontSize: 34, color: "#34d399", marginBottom: 40 }}>
        MetaMart · INDIA
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 76,
          fontWeight: 700,
          lineHeight: 1.1,
        }}
      >
        Everyday essentials,
        <br />
        considered.
      </div>
      <div style={{ fontSize: 26, color: "#a7b5c4", marginTop: 40 }}>
        Thoughtful finds. Clear prices. All in rupees.
      </div>
    </div>,
    size,
  );
}
