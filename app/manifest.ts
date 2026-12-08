import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AJM Monitoring — PO & Project Tracker",
    short_name: "AJM Monitor",
    description: "Dashboard eksekutif dan pemantauan progres PO & proyek AJM.",
    start_url: "/progress",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#F4F6F9",
    theme_color: "#C8102E",
    categories: ["business", "productivity"],
  };
}
