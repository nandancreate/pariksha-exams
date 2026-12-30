import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PARIKSHA — Karnataka & Central Govt Exam Tracker & PYQ Archive",
    short_name: "PARIKSHA",
    description:
      "Official exam notification cycles, eligibility calculator, and bilingual Karnataka–English PYQ mock tests.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F6F2",
    theme_color: "#141413",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
