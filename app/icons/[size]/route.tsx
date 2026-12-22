// Draws the MAYA app icon at the sizes phones ask for.
import { ImageResponse } from "next/og";

export const dynamicParams = false;
export const generateStaticParams = () => [{ size: "192" }, { size: "512" }];

export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const size = Number((await params).size);
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#e8601a", color: "#fff", fontSize: size * 0.6 }}>M</div>,
    { width: size, height: size },
  );
}
