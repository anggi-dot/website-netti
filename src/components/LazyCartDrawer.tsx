"use client";

import dynamic from "next/dynamic";

export const LazyCartDrawer = dynamic(
  () => import("./CartDrawer").then((mod) => mod.CartDrawer),
  { ssr: false, loading: () => null },
);
