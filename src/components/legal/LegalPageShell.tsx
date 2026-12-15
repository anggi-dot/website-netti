import Link from "next/link";
import { getBusinessIdentity, LEGAL_POLICY_LAST_UPDATED, LEGAL_POLICY_VERSION } from "@/lib/legal-config";
import { ShieldCheck } from "@/components/icons/StoreIcons";

export function BusinessIdentityCard() {
  const biz = getBusinessIdentity();

  return (
    <section
      className="legal-identity-card"
      aria-labelledby="legal-identity-heading"
    >
      <div className="legal-identity-head">
        <span className="legal-identity-badge">
          <ShieldCheck size={16} weight="fill" aria-hidden="true" />
          <span>Identitas &amp; Kontak Resmi Penyelenggara</span>
        </span>
        <span className="legal-version-pill">Versi {LEGAL_POLICY_VERSION}</span>
      </div>

      <h2 id="legal-identity-heading" style={{ marginTop: 10 }}>
        {biz.brandName} ({biz.domain})
      </h2>

      <dl className="legal-identity-grid">
        <div>
          <dt>Nama Usaha / Badan Hukum</dt>
          <dd>{biz.legalEntityName}</dd>
        </div>
        <div>
          <dt>Identitas Perizinan (NIB)</dt>
          <dd>{biz.registrationNo}</dd>
        </div>
        <div>
          <dt>Alamat Toko &amp; Operasional</dt>
          <dd>{biz.address}</dd>
        </div>
        <div>
          <dt>Jam Layanan &amp; Pickup</dt>
          <dd>{biz.pickupHours}</dd>
        </div>
        <div>
          <dt>Email Layanan Pelanggan</dt>
          <dd>
            <a href={`mailto:${biz.supportEmail}`} className="legal-inline-link">
              {biz.supportEmail}
            </a>
          </dd>
        </div>
        <div>
          <dt>Kontak Perlindungan Data (UU PDP)</dt>
          <dd>
            <a href={`mailto:${biz.dpoEmail}`} className="legal-inline-link">
              {biz.dpoEmail}
            </a>
          </dd>
        </div>
        <div>
          <dt>WhatsApp Resmi Layanan</dt>
          <dd>{biz.whatsappDisplay}</dd>
        </div>
        <div>
          <dt>Terakhir Diperbarui</dt>
          <dd>{LEGAL_POLICY_LAST_UPDATED}</dd>
        </div>
      </dl>
    </section>
  );
}

const LEGAL_NAV = [
  { href: "/legal/privacy-policy", label: "Kebijakan Privasi" },
  { href: "/legal/terms", label: "Syarat & Ketentuan" },
  { href: "/legal/refund-policy", label: "Pengiriman, Retur & Refund" },
  { href: "/legal/unsubscribe", label: "Berhenti Langganan Promo" },
] as const;

export function LegalPageShell({
  activeHref,
  title,
  subtitle,
  children,
}: {
  activeHref: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="container">
      <div className="legal-shell">
        <nav className="legal-subnav" aria-label="Navigasi dokumen hukum">
          {LEGAL_NAV.map((item) => {
            const active = item.href === activeHref;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`legal-subnav-link ${active ? "active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <article className="legal-card">
          <div className="legal-doc-header">
            <span className="legal-version-pill">
              Berlaku: {LEGAL_POLICY_LAST_UPDATED} · Versi {LEGAL_POLICY_VERSION}
            </span>
            <h1>{title}</h1>
            <p className="legal-lead">{subtitle}</p>
          </div>

          {children}

          <BusinessIdentityCard />
        </article>
      </div>
    </div>
  );
}
