import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/legal/LegalPageShell";
import { CookieSettingsButton } from "@/components/CookieSettingsButton";
import { getBusinessIdentity } from "@/lib/legal-config";

export const metadata: Metadata = {
  title: "Kebijakan Privasi — Baby Shop by Netti (netti.id)",
  description:
    "Kebijakan privasi, perlindungan data anak & orang tua/wali, pemroses data pihak ketiga, retensi data, serta hak subjek data sesuai UU PDP di netti.id.",
};

export default function LegalPrivacyPolicyPage() {
  const biz = getBusinessIdentity();

  return (
    <LegalPageShell
      activeHref="/legal/privacy-policy"
      title="Kebijakan Privasi"
      subtitle="Penjelasan transparan mengenai cara Baby Shop by Netti (netti.id) mengumpulkan, melindungi, menyimpan, dan memproses data pribadi pelanggan sesuai Undang-Undang Perlindungan Data Pribadi (UU No. 27 Tahun 2022)."
    >
      <h2>1. Data Pribadi yang Kami Kumpulkan</h2>
      <ul>
        <li>
          <strong>Data Identitas &amp; Kontak:</strong> nama lengkap, nomor WhatsApp/telepon,
          dan alamat email (opsional) yang Anda masukkan saat pendaftaran akun/member atau{" "}
          <em>guest checkout</em>.
        </li>
        <li>
          <strong>Data Pengiriman:</strong> alamat lengkap, kota/kecamatan, kode pos, catatan
          pengiriman, serta koordinat lokasi opsional khusus layanan kurir instan.
        </li>
        <li>
          <strong>Data Transaksi &amp; Kepatuhan:</strong> daftar produk/SKU yang dibeli, rincian
          harga, kode voucher, alias Mitra Referral (<code>?ref=alias</code>), status pembayaran,
          nomor resi, serta bukti persetujuan hukum (<em>LegalAcceptanceRecord</em>).
        </li>
        <li>
          <strong>Data Teknis &amp; Cookie:</strong> cookie esensial untuk menyimpan keranjang
          belanja, keamanan sesi, dan proteksi <em>rate limit</em>. Cookie analitik dan pemasaran
          hanya diaktifkan jika Anda secara sadar memilih setuju (<em>opt-in</em>).
        </li>
      </ul>

      <h2>2. Perlindungan Data Anak &amp; Persetujuan Orang Tua / Wali</h2>
      <p>
        Meskipun produk kami ditujukan untuk kebutuhan bayi dan anak, layanan situs web{" "}
        <strong>{biz.domain}</strong> ditujukan untuk transaksi oleh orang dewasa (berusia minimal
        18 tahun atau telah cakap hukum).
      </p>
      <ul>
        <li>
          Kami <strong>tidak secara sengaja mengumpulkan data pribadi anak</strong> di bawah umur
          tanpa persetujuan eksplisit dari orang tua atau wali yang sah sesuai ketentuan UU PDP.
        </li>
        <li>
          Penggunaan layanan oleh pihak di bawah usia 18 tahun wajib berada di bawah pengawasan dan
          persetujuan orang tua/wali.
        </li>
        <li>
          Apabila Anda mengetahui adanya data anak yang tercatat tanpa izin orang tua/wali, segera
          hubungi{" "}
          <a href={`mailto:${biz.dpoEmail}`} className="legal-inline-link">
            {biz.dpoEmail}
          </a>{" "}
          agar kami dapat memverifikasi dan menghapusnya segera.
        </li>
      </ul>

      <h2>3. Tujuan Pemrosesan &amp; Dasar Hukum</h2>
      <ul>
        <li>
          <strong>Pelaksanaan Perjanjian Transaksi:</strong> memproses pesanan, reservasi stok
          real-time, verifikasi pembayaran, pengiriman kurir, dan layanan purna jual/retur.
        </li>
        <li>
          <strong>Kewajiban Hukum:</strong> pencatatan pembukuan, perpajakan, bukti persetujuan
          konsumen, dan keamanan sistem anti-penipuan.
        </li>
        <li>
          <strong>Persetujuan Eksplisit (Opt-In):</strong> pengiriman informasi promo/voucher
          melalui WhatsApp atau email, serta pemuatan analitik/pixel iklan non-esensial. Anda
          dapat mencabut persetujuan ini kapan saja.
        </li>
      </ul>

      <h2>4. Pihak Ketiga &amp; Pemroses Data</h2>
      <p>
        Kami <strong>tidak pernah menjual atau menyewakan</strong> data pribadi pelanggan. Data
        hanya diteruskan secara terbatas kepada mitra pemroses data resmi sejauh diperlukan untuk
        menyelesaikan layanan:
      </p>
      <ul>
        <li>
          <strong>Penyedia Gerbang Pembayaran (Midtrans):</strong> memproses transaksi QRIS,
          Virtual Account, dan e-wallet secara terenkripsi. Kami tidak menyimpan PIN atau nomor
          kartu pembayaran Anda.
        </li>
        <li>
          <strong>Agregator &amp; Kurir Pengiriman (Biteship, JNE, J&amp;T, SPX, GoSend, GrabExpress):</strong>{" "}
          menerima nama penerima, nomor telepon, dan alamat pengiriman guna pengiriman paket.
        </li>
        <li>
          <strong>Infrastruktur Server &amp; Keamanan:</strong> layanan hosting, database terenkripsi,
          dan proteksi <em>rate limiting</em> yang menjaga keandalan sistem.
        </li>
        <li>
          <strong>Analitik / Pemasaran (Opsional):</strong> hanya dimuat bila Anda memberikan
          persetujuan aktif melalui panel Preferensi Cookie.
        </li>
      </ul>

      <h2>5. Batas Retensi (Masa Penyimpanan) Data</h2>
      <div className="legal-table-wrap">
        <table className="legal-table">
          <thead>
            <tr>
              <th>Kategori Data</th>
              <th>Masa Retensi</th>
              <th>Keterangan</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Data transaksi pesanan &amp; nota pembayaran</td>
              <td>5 tahun</td>
              <td>Kewajiban pencatatan transaksi &amp; perlindungan konsumen</td>
            </tr>
            <tr>
              <td>Bukti persetujuan legal (LegalAcceptanceRecord)</td>
              <td>5 tahun</td>
              <td>Rekam jejak kepatuhan &amp; audit persetujuan S&amp;K/Privasi</td>
            </tr>
            <tr>
              <td>Preferensi berlangganan promo (Marketing Opt-In)</td>
              <td>Hingga dicabut</td>
              <td>Dihapus/dinonaktifkan segera setelah permintaan unsubscribe</td>
            </tr>
            <tr>
              <td>Cookie preferensi persetujuan browser</td>
              <td>12 bulan</td>
              <td>Dapat diubah atau dicabut kapan saja lewat Pengaturan Cookie</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>6. Hak Anda &amp; Alur Permintaan Akses, Koreksi, atau Penghapusan Data</h2>
      <p>Sesuai UU PDP, Anda berhak untuk:</p>
      <ul>
        <li>Meminta salinan dan informasi mengenai data pribadi Anda yang kami simpan.</li>
        <li>Meminta perbaikan (koreksi) atas data yang tidak akurat atau belum mutakhir.</li>
        <li>Menarik persetujuan pemasaran atau cookie non-esensial kapan saja.</li>
        <li>
          Meminta penghapusan atau pemusnahan data pribadi (sepanjang tidak bertentangan dengan
          kewajiban retensi hukum/transaksi yang masih aktif).
        </li>
      </ul>
      <p>
        <strong>Cara Mengajukan Permintaan:</strong> kirim email ke{" "}
        <a href={`mailto:${biz.dpoEmail}`} className="legal-inline-link">
          {biz.dpoEmail}
        </a>{" "}
        dengan subjek <code>[Permintaan Data UU PDP]</code> disertai nama lengkap, nomor WhatsApp
        terdaftar, dan jenis permintaan. Kami memberikan konfirmasi penerimaan maksimal{" "}
        <strong>3×24 jam kerja</strong> dan menyelesaikan proses verifikasi serta tindak lanjut
        maksimal <strong>14 hari kerja</strong>.
      </p>

      <div className="legal-action-row">
        <CookieSettingsButton className="btn btn-outline" label="Ubah Preferensi Cookie" />
        <Link href="/legal/unsubscribe" className="btn btn-soft">
          Berhenti Langganan Promo
        </Link>
      </div>
    </LegalPageShell>
  );
}
