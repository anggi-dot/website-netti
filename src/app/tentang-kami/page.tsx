import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle, Storefront, StoreIconTile } from "@/components/icons/StoreIcons";
import { getBusinessIdentity, isConfiguredBusinessValue } from "@/lib/legal-config";

export const metadata: Metadata = {
  title: "Tentang Kami — Baby Shop by Netti",
  description: "Profil resmi toko perlengkapan bayi & anak Baby Shop by Netti (Caring for Every Step).",
};

export default function TentangKamiPage() {
  const biz = getBusinessIdentity();
  const hasAddress = isConfiguredBusinessValue(biz.address);

  return (
    <div className="container">
      <div className="legal-shell">
        <article className="legal-card">
          <span className="hero-eyebrow" style={{ marginBottom: 10 }}>
            <Storefront size={16} weight="fill" />
            <span>Toko Resmi Perlengkapan Bayi &amp; Anak</span>
          </span>
          <h1>Tentang Baby Shop by Netti</h1>
          <p className="footer-muted" style={{ marginTop: 0 }}>
            Caring for Every Step — Menghadirkan produk perawatan bayi, skincare, perlengkapan makan, pakaian, dan kebutuhan ibu-bayi yang 100% original.
          </p>

          <h2>1. Komitmen Produk Asli &amp; Stok Transparan</h2>
          <p>
            Seluruh katalog di website resmi Baby Shop by Netti terhubung langsung dengan sistem operasional toko (<strong>ALPOSIA Netti BOS</strong>). Harga, varian, dan status ketersediaan barang disinkronkan secara real-time dengan gudang fisik kami tanpa ulasan buatan maupun stok fiktif.
          </p>

          <h2>2. Kemudahan Belanja Omnichannel</h2>
          <div className="contact-grid">
            <div className="contact-box">
              <StoreIconTile>
                <CheckCircle size={26} weight="duotone" color="#F74D8B" />
              </StoreIconTile>
              <div>
                <strong>Toko Fisik &amp; Store Pickup Rp 0</strong>
                <p style={{ margin: "4px 0 0", fontSize: "0.86rem" }}>
                  {biz.pickupLocationName}
                  {hasAddress ? ` · ${biz.address}` : ""}
                  <br />
                  Jam pickup: {biz.pickupHours}
                </p>
              </div>
            </div>
            <div className="contact-box">
              <StoreIconTile>
                <Storefront size={26} weight="duotone" color="#F74D8B" />
              </StoreIconTile>
              <div>
                <strong>Kanal Resmi Terintegrasi</strong>
                <p style={{ margin: "4px 0 0", fontSize: "0.86rem" }}>
                  Tersedia di Website Resmi, Shopee, TikTok Shop, Tokopedia, Lazada, dan GrabMart.
                </p>
              </div>
            </div>
          </div>

          <div style={{ marginTop: 20, display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link href="/katalog" className="btn btn-cta">
              <span>Lihat Katalog Produk</span>
              <ArrowRight size={18} weight="bold" />
            </Link>
            <Link href="/kontak" className="btn btn-outline">
              <span>Hubungi Kami</span>
            </Link>
          </div>
        </article>
      </div>
    </div>
  );
}
