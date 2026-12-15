import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Baby Shop by Netti — Caring for Every Step",
    short_name: "Netti",
    description:
      "Toko online resmi Baby Shop by Netti. Perlengkapan bayi, skincare, mandi, dan paket hemat original pilihan Bunda.",
    start_url: "/",
    display: "standalone",
    background_color: "#F8FAFC",
    theme_color: "#DB2777",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
