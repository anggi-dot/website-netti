import type { Metadata } from "next";
import { Suspense } from "react";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";
import "./globals.css";
import { CartProvider } from "@/components/CartContext";
import { LazyCartDrawer } from "@/components/LazyCartDrawer";
import { ConsentProvider } from "@/components/ConsentBanner";
import { WishlistProvider } from "@/components/WishlistContext";
import { StoreIconProvider } from "@/components/icons/StoreIcons";
import { StoreMotionProvider } from "@/components/StoreMotionProvider";
import { BrandSplashLoader } from "@/components/BrandSplashLoader";
import { ReferralCapture } from "@/components/ReferralCapture";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";
import { MobileBottomNav } from "@/components/MobileBottomNav";

export const metadata: Metadata = {
  title: "Baby Shop by Netti — Caring for Every Step",
  description:
    "Toko online resmi Baby Shop by Netti. Perlengkapan bayi, skincare, mandi, dan paket hemat original pilihan Bunda.",
  icons: {
    icon: [
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>
        <StoreMotionProvider>
          <StoreIconProvider>
            <CartProvider>
              <WishlistProvider>
                <ConsentProvider>
                  <a href="#main-content" className="skip-to-content">
                    Langsung ke konten utama
                  </a>
                  <BrandSplashLoader />
                  <Suspense fallback={null}>
                    <ReferralCapture />
                  </Suspense>
                  <div className="app-shell">
                    <StoreHeader />
                    <main id="main-content" className="main-content" tabIndex={-1}>
                      {children}
                    </main>
                    <StoreFooter />
                    <MobileBottomNav />
                    <LazyCartDrawer />
                  </div>
                </ConsentProvider>
              </WishlistProvider>
            </CartProvider>
          </StoreIconProvider>
        </StoreMotionProvider>
      </body>
    </html>
  );
}
