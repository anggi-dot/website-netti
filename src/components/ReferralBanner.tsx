"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Sparkle } from "./icons/StoreIcons";
import type { StorefrontReferralProgram } from "@/lib/types";

export function ReferralBanner({ program }: { program?: StorefrontReferralProgram | null }) {
  const commissionPct = program?.commissionPct ?? 2;
  const cookieDays = program?.cookieDays ?? 14;

  return (
    <section className="section referral-banner" aria-label="Program Mitra Referral Baby Shop by Netti">
      <div className="referral-banner-copy">
        <span className="referral-pill">
          <Sparkle size={14} weight="fill" />
          <span>Program Mitra Bunda (?ref=alias)</span>
        </span>
        <h2>Bagikan Produk Favorit Bunda, Dapatkan Komisi {commissionPct}%</h2>
        <p>
          Rekomendasikan perlengkapan bayi ori Baby Shop by Netti lewat tautan pribadi{" "}
          <code>?ref=nama-bunda</code> di WhatsApp, TikTok, atau Instagram. Komisi otomatis tercatat selama{" "}
          <strong>{cookieDays} hari</strong> untuk setiap pesanan yang berhasil.
        </p>
      </div>

      <div className="referral-banner-actions">
        <motion.div whileTap={{ scale: 0.97 }} transition={{ duration: 0.15, ease: "easeOut" }}>
          <Link href="/kontak?topik=mitra-referral" className="btn btn-cta" style={{ minHeight: 44 }}>
            <span>Daftar Jadi Mitra</span>
            <ArrowRight size={18} weight="bold" />
          </Link>
        </motion.div>
        <Link href="/tentang-kami" className="btn btn-outline" style={{ minHeight: 44 }}>
          <span>Cara Kerja</span>
        </Link>
      </div>
    </section>
  );
}
