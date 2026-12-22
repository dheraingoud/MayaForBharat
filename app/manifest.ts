// Lets people install MAYA on their home screen.
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MAYA",
    short_name: "MAYA",
    description: "Build apps by speaking, in Hindi or English.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#f5f4f0",
    theme_color: "#f5f4f0",
    icons: [192, 512].map((size) => ({ src: `/icons/${size}`, sizes: `${size}x${size}`, type: "image/png" })),
  };
}
