import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/legal/LegalPageShell";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan — Baby Shop by Netti (netti.id)",
  description:
    "Syarat dan ketentuan transaksi, transparansi harga, promo/voucher, dan aturan program Mitra Referral (?ref=alias) di netti.id.",
};

export default function LegalTermsPage() {
  return (
    <LegalPageShell
      activeHref="/legal/terms"
      title="Syarat & Ketentuan"
      subtitle="Ketentuan penggunaan layanan, tata cara transaksi belanja, aturan promo, dan ketentuan Program Mitra Referral resmi pada situs web Baby Shop by Netti (netti.id)."
    >
      <h2>1. Ketentuan Umum &amp; Kecakapan Hukum</h2>
      <ul>
        <li>
          Dengan menggunakan situs web <strong>netti.id</strong> dan mencentang persetujuan pada
          halaman pendaftaran atau checkout, Anda menyatakan telah membaca, memahami, dan
          menyetujui seluruh Syarat &amp; Ketentuan ini beserta{" "}
          <Link href="/legal/privacy-policy" className="legal-inline-link">
            Kebijakan Privasi
          </Link>{" "}
          dan{" "}
          <Link href="/legal/refund-policy" className="legal-inline-link">
            Kebijakan Pengiriman, Retur &amp; Refund
          </Link>
          .
        </li>
        <li>
          Transaksi dilakukan oleh pengguna yang telah berusia minimal 18 tahun atau memiliki
          persetujuan sah dari orang tua/wali.
        </li>
      </ul>

      <h2>2. Transaksi, Harga &amp; Ketersediaan Stok</h2>
      <ul>
        <li>
          Seluruh harga produk ditampilkan secara transparan dalam mata uang{" "}
          <strong>Rupiah (IDR)</strong> dan disinkronkan langsung dengan sistem stok toko resmi
          Baby Shop by Netti.
        </li>
        <li>
          Rincian subtotal produk, potongan voucher (jika berlaku), dan ongkos kirim ditampilkan
          lengkap sebelum Anda mengonfirmasi pembayaran. Tidak ada biaya layanan tersembunyi.
        </li>
        <li>
          Saat pesanan dibuat, stok fisik direservasi sementara selama batas waktu pembayaran
          (30 menit untuk QRIS/e-wallet atau 24 jam untuk Virtual Account). Apabila pembayaran
          melewati batas waktu, pesanan dibatalkan otomatis dan stok dilepas kembali.
        </li>
        <li>
          Seluruh kalkulasi harga final, diskon voucher, dan biaya pengiriman divalidasi secara
          otomatis di sisi server.
        </li>
      </ul>

      <h2>3. Promo, Voucher &amp; Flash Sale</h2>
      <ul>
        <li>
          Kode voucher kanal <code>WEBSITE</code> tunduk pada ketentuan minimum belanja, masa
          berlaku, dan kuota promo yang aktif pada server.
        </li>
        <li>
          Seluruh jadwal promo atau hitung mundur (<em>countdown</em>) yang tampil di situs web
          terikat pada jadwal tayang asli di database (<code>endDate</code>). Promo otomatis
          berakhir setelah tanggal dan waktu jadwal terlewati.
        </li>
        <li>
          Voucher atau diskon periode tidak dapat diuangkan dan mengikuti ketentuan penggabungan
          promo yang berlaku pada sistem toko.
        </li>
      </ul>

      <h2>4. Aturan Program Mitra Referral (?ref=alias)</h2>
      <p>
        Baby Shop by Netti menyediakan program apresiasi <strong>Mitra Referral</strong> melalui
        tautan khusus berformat <code>https://netti.id/?ref=alias</code> dengan ketentuan berikut:
      </p>
      <ul>
        <li>
          <strong>Mekanisme Atribusi (Last-Click):</strong> kunjungan melalui tautan{" "}
          <code>?ref=alias</code> dicatat secara aman selama masa berlaku atribusi yang aktif
          (standar 14 hari sejak klik terakhir, kecuali diubah pada pengaturan program resmi).
        </li>
        <li>
          <strong>Syarat Kelayakan Komisi:</strong> komisi hanya dihitung dari pesanan yang
          berhasil dibayar lunas, tidak dibatalkan, tidak diretur/refund, dan telah selesai
          diterima pembeli.
        </li>
        <li>
          <strong>Larangan Penyalahgunaan:</strong> dilarang melakukan <em>self-referral</em>{" "}
          (membeli dengan tautan sendiri), spam tautan, iklan berbayar yang meniru merek resmi
          Baby Shop by Netti, atau membuat klaim produk/harga yang menyesatkan.
        </li>
        <li>
          <strong>Verifikasi &amp; Pembatalan:</strong> Baby Shop by Netti berhak melakukan audit,
          menunda, atau membatalkan komisi apabila ditemukan indikasi kecurangan atau pelanggaran
          ketentuan program.
        </li>
      </ul>

      <h2>5. Bukti Persetujuan &amp; Perubahan Ketentuan</h2>
      <p>
        Setiap persetujuan yang Anda berikan saat pendaftaran maupun checkout dicatat secara
        elektronik beserta versi kebijakan dan waktu persetujuan (<em>timestamp</em>) sebagai
        bukti transaksi yang sah. Kami dapat memperbarui ketentuan ini sewaktu-waktu dengan
        menampilkan tanggal pembaruan dan nomor versi terbaru di bagian atas halaman.
      </p>
    </LegalPageShell>
  );
}
