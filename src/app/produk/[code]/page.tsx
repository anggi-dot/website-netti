import Link from "next/link";
import { ArrowLeft, Storefront } from "@phosphor-icons/react/dist/ssr";
import { BosConnectorError, fetchStorefrontProduct } from "@/lib/bos-client";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import type { StorefrontProductDetail } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;

  let product: StorefrontProductDetail | null = null;
  let errorMessage: string | null = null;

  try {
    product = await fetchStorefrontProduct(code);
  } catch (err) {
    errorMessage =
      err instanceof BosConnectorError
        ? err.message
        : "Produk tidak ditemukan atau katalog POS sedang tidak dapat dijangkau.";
  }

  if (!product) {
    return (
      <div className="container" style={{ marginTop: 24 }}>
        <Link href="/katalog" className="section-link" style={{ marginBottom: 14 }}>
          <ArrowLeft size={16} weight="bold" />
          <span>Kembali ke Katalog</span>
        </Link>
        <div className="notice-box">
          <Storefront size={36} weight="duotone" color="var(--netti-primary)" />
          <h3>Detail Produk Tidak Tersedia</h3>
          <p>{errorMessage || "Produk tidak ditemukan."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ marginTop: 18 }}>
      <Link href="/katalog" className="section-link" style={{ marginBottom: 12 }}>
        <ArrowLeft size={16} weight="bold" />
        <span>Kembali ke Katalog</span>
      </Link>
      <ProductDetailClient product={product} />
    </div>
  );
}
