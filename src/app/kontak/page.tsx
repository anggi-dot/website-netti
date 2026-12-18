import type { Metadata } from "next";
import Link from "next/link";
import { Storefront, StoreIconTile, Truck } from "@/components/icons/StoreIcons";
import { getBusinessIdentity, isConfiguredBusinessValue } from "@/lib/legal-config";

export const metadata: Metadata = {
  title: "Hubungi Kami — Baby Shop by Netti",
  description: "Kontak resmi, alamat toko, dan jam layanan pelanggan Baby Shop by Netti.",
};

export default function KontakPage() {
  const biz = getBusinessIdentity();
  const hasAddress = isConfiguredBusinessValue(biz.address);
  const storeEmail = process.env.NEXT_PUBLIC_STORE_EMAIL || "bshopnetti1970@gmail.com";
  const storePhone = process.env.NEXT_PUBLIC_STORE_PHONE || "+62 822-8495-8716";

  return (
    <div className="container">
      <div className="legal-shell">
        <article className="legal-card">
          <h1>Hubungi Baby Shop by Netti</h1>
          <p className="footer-muted" style={{ marginTop: 0 }}>
            Butuh bantuan memilih produk bayi, cek status pesanan, atau konfirmasi Store Pickup? Tim kami siap membantu setiap hari.
          </p>

          <div className="contact-grid">
            <div className="contact-box">
              <StoreIconTile>
                <Storefront size={26} weight="duotone" color="#F74D8B" />
              </StoreIconTile>
              <div>
                <strong>Lokasi & Alamat Pickup</strong>
                <p style={{ margin: "4px 0 0", fontSize: "0.86rem" }}>{biz.pickupLocationName}</p>
                {hasAddress && (
                  <p style={{ margin: "4px 0 0", fontSize: "0.86rem" }}>{biz.address}</p>
                )}
                <p style={{ margin: "4px 0 0", fontSize: "0.84rem", color: "var(--netti-text-muted)" }}>
                  Jam pickup: {biz.pickupHours}
                </p>
              </div>
            </div>

            <div className="contact-box">
              <StoreIconTile>
                <Truck size={26} weight="duotone" color="#F74D8B" />
              </StoreIconTile>
              <div>
                <strong>Layanan Pelanggan &amp; Kerjasama</strong>
                <p style={{ margin: "4px 0 0", fontSize: "0.86rem" }}>
                  WhatsApp / Telepon: <strong>{storePhone}</strong>
                </p>
                <p style={{ margin: "4px 0 0", fontSize: "0.86rem" }}>
                  Email Resmi: <strong>{storeEmail}</strong>
                </p>
              </div>
            </div>
          </div>

          <div style={{ marginTop: 20, display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link href="/lacak" className="btn btn-cta">
              <span>Lacak Status Pesanan</span>
            </Link>
            <Link href="/privacy" className="btn btn-outline">
              <span>Kebijakan Privasi</span>
            </Link>
          </div>
        </article>
      </div>
    </div>
  );
}
