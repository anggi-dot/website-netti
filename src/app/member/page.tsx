import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle,
  ClockCountdown,
  Coin,
  Gift,
  Sparkle,
  Storefront,
  Tag,
} from "@/components/icons/StoreIcons";
import { formatIdr } from "@/lib/format";
import { getBusinessIdentity } from "@/lib/legal-config";

export const metadata: Metadata = {
  title: "Member Bulanan (Netti Club) — Baby Shop by Netti",
  description:
    "Berlangganan Member Bulanan Baby Shop by Netti untuk menikmati harga khusus member, promo periode eksklusif, dan poin belanja di toko fisik maupun website.",
};

const MONTHLY_PRICE_RP = Number(process.env.NEXT_PUBLIC_MEMBER_MONTHLY_PRICE_RP) || 29000;

export default function MemberSubscriptionPage() {
  const biz = getBusinessIdentity();
  const waText = encodeURIComponent(
    "Halo Baby Shop by Netti, saya ingin mengaktifkan langganan Member Bulanan (Netti Club) untuk belanja di toko & online.",
  );
  const waSubscribeHref = `${biz.whatsappLink}?text=${waText}`;

  return (
    <div className="container content-fade-in">
      <div className="member-page-shell">
        {/* Hero Kartu Langganan Member Bulanan */}
        <section className="member-hero-card" aria-labelledby="member-heading">
          <div className="member-hero-copy">
            <span className="referral-pill">
              <Sparkle size={14} weight="fill" />
              <span>Langganan bulanan · berlaku di toko fisik &amp; online</span>
            </span>
            <h1 id="member-heading" className="member-hero-title">
              Netti Club — Member Bulanan Eksklusif Bunda
            </h1>
            <p className="member-hero-lead">
              Berbeda dengan akun belanja gratis biasa, langganan Member Bulanan membuka harga
              khusus member, promo periode khusus, serta pengumpulan poin yang berlaku langsung di
              kasir toko Baby Shop by Netti maupun website <strong>netti.id</strong>.
            </p>
            <div className="member-hero-actions">
              <a
                href={waSubscribeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-cta"
              >
                <span>Aktifkan Member Bulanan</span>
                <ArrowRight size={17} weight="bold" />
              </a>
              <Link href="/daftar" className="btn btn-outline">
                <span>Buat akun gratis dulu</span>
              </Link>
              <Link href="/mitra-referral" className="btn btn-outline">
                <span>Panel Mitra Referral</span>
              </Link>
            </div>
          </div>

          <div className="member-price-card" aria-label="Paket langganan bulanan">
            <span className="member-plan-badge">Paling hemat untuk belanja rutin</span>
            <div className="member-price-line">
              <strong className="member-price-amount">{formatIdr(MONTHLY_PRICE_RP)}</strong>
              <span className="member-price-period">/ bulan</span>
            </div>
            <p className="footer-muted" style={{ marginTop: 6 }}>
              Berlaku 30 hari di toko fisik &amp; website. Tanpa komitmen jangka panjang, bisa
              berhenti kapan saja.
            </p>
            <ul className="member-plan-checklist">
              <li>
                <CheckCircle size={16} weight="fill" color="var(--netti-primary)" />
                <span>Harga khusus member (lebih hemat dari harga normal)</span>
              </li>
              <li>
                <CheckCircle size={16} weight="fill" color="var(--netti-primary)" />
                <span>Diskon periode eksklusif khusus member tiap bulan</span>
              </li>
              <li>
                <CheckCircle size={16} weight="fill" color="var(--netti-primary)" />
                <span>Kumpulkan &amp; tukar poin belanja di toko maupun online</span>
              </li>
              <li>
                <CheckCircle size={16} weight="fill" color="var(--netti-primary)" />
                <span>Prioritas stok promo &amp; paket bundle spesial Bunda</span>
              </li>
            </ul>
          </div>
        </section>

        {/* 3 Pilar Keuntungan Eksklusif Toko + Online */}
        <section className="section" aria-label="Keuntungan eksklusif member bulanan">
          <div className="section-header">
            <h2 className="section-title">Keuntungan di Toko Fisik &amp; Website</h2>
          </div>
          <div className="member-benefits-grid">
            <article className="panel member-benefit-card">
              <div className="store-icon-tile">
                <Tag size={24} weight="duotone" color="var(--netti-primary)" />
              </div>
              <h3>Harga Khusus Member</h3>
              <p className="footer-muted">
                Nikmati 2 tingkat harga resmi — harga member otomatis lebih hemat dibanding harga
                normal pada produk pilihan setiap hari.
              </p>
            </article>

            <article className="panel member-benefit-card">
              <div className="store-icon-tile">
                <Storefront size={24} weight="duotone" color="var(--netti-primary)" />
              </div>
              <h3>Satu Member untuk 2 Kanal</h3>
              <p className="footer-muted">
                Cukup sebutkan nomor WhatsApp saat belanja di kasir toko Baby Shop by Netti atau
                checkout di website — keuntungan member langsung aktif.
              </p>
            </article>

            <article className="panel member-benefit-card">
              <div className="store-icon-tile">
                <Gift size={24} weight="duotone" color="var(--netti-primary)" />
              </div>
              <h3>Poin &amp; Promo Periode Khusus</h3>
              <p className="footer-muted">
                Dapatkan akses diskon periode khusus member dan kumpulkan poin dari setiap transaksi
                untuk ditukar potongan belanja berikutnya.
              </p>
            </article>
          </div>
        </section>

        <section className="section" aria-labelledby="loyalty-heading">
          <div className="section-header">
            <h2 id="loyalty-heading" className="section-title">
              Status Poin &amp; Tier Netti Club
            </h2>
          </div>
          <div className="panel loyalty-availability-panel" role="status" aria-live="polite">
            <div className="loyalty-availability-head">
              <span className="cms-eyebrow">
                <Coin size={14} weight="duotone" />
                <span>Loyalty · Netti BOS</span>
              </span>
              <h3>Saldo poin &amp; tier belum tersedia di website</h3>
              <p className="footer-muted">
                Website belum terhubung ke endpoint loyalitas BOS. Kami tidak menampilkan angka poin,
                tier, atau status langganan yang belum terverifikasi agar tidak ada data fiktif.
              </p>
            </div>
            <div className="loyalty-availability-grid">
              <div className="loyalty-availability-item">
                <span>Saldo poin</span>
                <strong style={{ fontVariantNumeric: "tabular-nums" }}>—</strong>
                <span>Menunggu endpoint BOS</span>
              </div>
              <div className="loyalty-availability-item">
                <span>Tier member</span>
                <strong style={{ fontVariantNumeric: "tabular-nums" }}>—</strong>
                <span>Menunggu endpoint BOS</span>
              </div>
              <div className="loyalty-availability-item">
                <span>Status langganan</span>
                <strong style={{ fontVariantNumeric: "tabular-nums" }}>—</strong>
                <span>Menunggu endpoint BOS</span>
              </div>
            </div>
            <p className="loyalty-contract-note">
              <ClockCountdown size={15} weight="bold" />
              <span>
                Penukaran poin di checkout belum diaktifkan sampai BOS menyediakan validasi saldo dan
                aturan penukaran.
              </span>
            </p>
          </div>
        </section>

        {/* Tabel Perbandingan Jelas: Akun Gratis vs Member Bulanan */}
        <section className="section" aria-labelledby="compare-heading">
          <div className="section-header">
            <h2 id="compare-heading" className="section-title">
              Perbandingan Akun Gratis vs Member Bulanan
            </h2>
          </div>
          <div className="panel member-compare-wrap">
            <table className="member-compare-table">
              <thead>
                <tr>
                  <th>Fasilitas</th>
                  <th>Akun Gratis</th>
                  <th className="is-highlight">Member Bulanan</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Biaya berlangganan</td>
                  <td style={{ fontVariantNumeric: "tabular-nums" }}>Rp 0</td>
                  <td className="is-highlight" style={{ fontVariantNumeric: "tabular-nums" }}>
                    {formatIdr(MONTHLY_PRICE_RP)} / bulan
                  </td>
                </tr>
                <tr>
                  <td>Simpan wishlist &amp; lacak pesanan otomatis</td>
                  <td>Termasuk</td>
                  <td className="is-highlight">Termasuk</td>
                </tr>
                <tr>
                  <td>Promo periode umum &amp; voucher website</td>
                  <td>Termasuk</td>
                  <td className="is-highlight">Termasuk</td>
                </tr>
                <tr>
                  <td>Harga khusus member di toko fisik &amp; website</td>
                  <td>—</td>
                  <td className="is-highlight">Aktif otomatis</td>
                </tr>
                <tr>
                  <td>Diskon periode khusus member bulanan</td>
                  <td>—</td>
                  <td className="is-highlight">Eksklusif member</td>
                </tr>
                <tr>
                  <td>Kumpulkan &amp; tukar poin belanja</td>
                  <td>—</td>
                  <td className="is-highlight">Berlaku di toko &amp; online</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
