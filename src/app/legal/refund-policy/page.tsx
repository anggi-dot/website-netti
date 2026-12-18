import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/legal/LegalPageShell";
import { getBusinessIdentity } from "@/lib/legal-config";

export const metadata: Metadata = {
  title: "Kebijakan Pengiriman, Retur & Refund — Baby Shop by Netti (netti.id)",
  description:
    "Transparansi rincian biaya, pilihan pengiriman, syarat retur produk bayi/skincare/pakaian, serta prosedur penyelesaian refund di netti.id.",
};

export default function LegalRefundPolicyPage() {
  const biz = getBusinessIdentity();

  return (
    <LegalPageShell
      activeHref="/legal/refund-policy"
      title="Kebijakan Pengiriman, Retur & Refund"
      subtitle="Komitmen transparansi biaya, pengiriman aman, dan perlindungan konsumen untuk setiap pembelian produk bayi & anak di Baby Shop by Netti (netti.id)."
    >
      <h2>1. Transparansi Rincian Biaya (Tanpa Biaya Tersembunyi)</h2>
      <ul>
        <li>
          Sebelum Anda menekan tombol pembayaran pada halaman Checkout, sistem menampilkan rincian
          lengkap: <strong>Subtotal Produk</strong>, <strong>Potongan Voucher</strong> (bila ada),{" "}
          <strong>Ongkos Kirim</strong> sesuai tarif kurir resmi, dan{" "}
          <strong>Total Bayar Akhir</strong>.
        </li>
        <li>
          Tidak ada biaya penanganan, biaya aplikasi, atau potongan tambahan tersembunyi di luar
          rincian yang ditampilkan sebelum pembayaran.
        </li>
        <li>
          Pilihan <strong>Ambil di Toko (Store Pickup) di {biz.pickupLocationName}</strong> selalu
          berbiaya <strong>Rp 0</strong>.
        </li>
      </ul>

      <h2>2. Pilihan &amp; Estimasi Pengiriman</h2>
      <ul>
        <li>
          <strong>Kurir Reguler (JNE / J&amp;T / SPX via Biteship):</strong> diproses setelah
          pembayaran terverifikasi lunas. Estimasi tiba mengikuti layanan kurir tujuan.
        </li>
        <li>
          <strong>Kurir Instan / Same-Day (GoSend / GrabExpress):</strong> tersedia dalam jam
          operasional toko ({biz.pickupHours}) untuk area jangkauan layanan instan.
        </li>
        <li>
          <strong>Ambil di Toko (Store Pickup Rp 0):</strong> pesanan disiapkan oleh tim toko
          dan dapat diambil setelah status berubah menjadi <em>Siap Diambil di Toko</em> melalui{" "}
          <Link href="/lacak" className="legal-inline-link">
            halaman Lacak Pesanan
          </Link>
          .
        </li>
      </ul>

      <h2>3. Syarat Retur Produk Bayi, Skincare &amp; Pakaian</h2>
      <p>
        Demi menjaga keamanan, kebersihan, dan higienitas seluruh produk bayi &amp; anak,
        ketentuan retur dan penukaran barang berlaku sebagai berikut:
      </p>
      <ul>
        <li>
          <strong>Produk Skincare, Mandi, Minyak Telon &amp; Konsumsi Bayi:</strong> hanya dapat
          diretur jika diterima dalam kondisi rusak, bocor, pecah, salah kirim varian/item, atau
          mendekati/melewati tanggal kedaluwarsa. Produk yang segel higienitasnya sudah dibuka
          oleh pembeli tidak dapat ditukar karena alasan berubah pikiran.
        </li>
        <li>
          <strong>Pakaian, Kain &amp; Perlengkapan Bayi:</strong> dapat diajukan penukaran atau
          retur apabila barang salah kirim/cacat produksi, atau penukaran ukuran (khusus ketentuan
          toko) dengan syarat{" "}
          <strong>belum dicuci, belum dipakai, hangtag &amp; kemasan asli masih utuh</strong>.
        </li>
        <li>
          <strong>Bukti Video Unboxing:</strong> klaim kerusakan, kekurangan item, atau kesalahan
          pengiriman wajib melampirkan video unboxing utuh tanpa jeda (memperlihatkan label resi
          hingga isi paket) maksimal <strong>2×24 jam</strong> sejak status paket diterima kurir.
        </li>
      </ul>

      <h2>4. Prosedur Penyelesaian Retur &amp; Pengembalian Dana (Refund)</h2>
      <ol className="legal-ordered-list">
        <li>
          <strong>Ajukan Laporan:</strong> hubungi layanan pelanggan melalui email{" "}
          <a href={`mailto:${biz.supportEmail}`} className="legal-inline-link">
            {biz.supportEmail}
          </a>{" "}
          atau WhatsApp resmi toko dengan menyertakan nomor pesanan (<code>SO-WEB-...</code>),
          foto/video unboxing, dan penjelasan kendala.
        </li>
        <li>
          <strong>Verifikasi Tim Toko (1–2 Hari Kerja):</strong> tim kami mengecek bukti dan
          mencocokkan dengan rekaman pengemasan gudang.
        </li>
        <li>
          <strong>Pengiriman Balik / Penggantian:</strong> apabila klaim disetujui karena
          kesalahan toko atau cacat produk, biaya ongkos kirim pengembalian dan pengiriman ulang
          ditanggung sepenuhnya oleh Baby Shop by Netti.
        </li>
        <li>
          <strong>Pencairan Refund (3–7 Hari Kerja):</strong> pengembalian dana diproses ke
          metode pembayaran awal atau rekening bank atas nama pemesan maksimal 3–7 hari kerja
          setelah barang retur diterima dan diverifikasi (atau langsung disetujui untuk kasus
          kekurangan item/pembatalan stok).
        </li>
      </ol>
    </LegalPageShell>
  );
}
