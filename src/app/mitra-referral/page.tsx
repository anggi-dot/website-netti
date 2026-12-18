import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "@/components/icons/StoreIcons";
import { ReferralPartnerPanel } from "@/components/ReferralPartnerPanel";

export const metadata: Metadata = {
  title: "Mitra Referral — Baby Shop by Netti",
  description:
    "Buat dan salin tautan referral resmi Baby Shop by Netti. Ringkasan klik, konversi, dan saldo komisi menunggu endpoint Netti BOS.",
};

export default function MitraReferralPage() {
  return (
    <div className="container content-fade-in" style={{ marginTop: 20, marginBottom: 24 }}>
      <div className="section-header" style={{ marginBottom: 14 }}>
        <div>
          <span className="hero-eyebrow" style={{ marginBottom: 8 }}>
            <span>Komunitas Bunda · Mitra Resmi</span>
          </span>
          <h1 className="section-title" style={{ fontSize: "1.45rem" }}>
            Mitra Referral Baby Shop by Netti
          </h1>
          <p className="footer-muted" style={{ marginTop: 4 }}>
            Buat kode referral Bunda sendiri dan bagikan tautan resmi ke komunitas. Data komisi
            dan pencairan tetap dikelola Netti BOS.
          </p>
        </div>
        <Link href="/member" className="section-link">
          <ArrowLeft size={16} weight="bold" />
          <span>Halaman Member</span>
        </Link>
      </div>

      <ReferralPartnerPanel />
    </div>
  );
}
