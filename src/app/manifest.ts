import type { MetadataRoute } from "next";

/** Voor "Zet op beginscherm": eigen icoon en volledig scherm, zonder adresbalk (SPEC §9.3, PWA). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "OS Steakhouse",
    short_name: "OS Steakhouse",
    lang: "nl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#131313",
    theme_color: "#131313",
    icons: [
      { src: "/icoon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icoon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icoon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
