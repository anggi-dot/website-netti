import { NextRequest, NextResponse } from "next/server";
import { BosConnectorError, fetchStorefrontCatalog } from "@/lib/bos-client";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const minPriceRaw = sp.get("minPrice");
  const maxPriceRaw = sp.get("maxPrice");
  const pageRaw = Number(sp.get("page") ?? "1");
  const limitRaw = Number(sp.get("limit") ?? "0");
  const page = Number.isInteger(pageRaw) && pageRaw >= 1 ? pageRaw : 1;
  const limit = Number.isInteger(limitRaw) && limitRaw >= 1 ? Math.min(48, limitRaw) : 0;

  try {
    const data = await fetchStorefrontCatalog({
      q: sp.get("q") || undefined,
      category: sp.get("category") || undefined,
      brand: sp.get("brand") || undefined,
      inStockOnly: sp.get("inStockOnly") === "true",
      bundleOnly: sp.get("bundle") === "true",
      minPrice: minPriceRaw ? Number(minPriceRaw) : undefined,
      maxPrice: maxPriceRaw ? Number(maxPriceRaw) : undefined,
    });

    // fetchStorefrontCatalog caches/dedupes per-filter responses for 15 seconds in bos-client.
    const total = data.total > 0 ? data.total : data.items.length;
    const paginatedItems =
      limit > 0 ? data.items.slice((page - 1) * limit, page * limit) : data.items;
    const totalPages = limit > 0 ? Math.max(1, Math.ceil(total / limit)) : 1;

    return NextResponse.json(
      {
        ...data,
        items: paginatedItems,
        total,
        page,
        limit: limit || total,
        totalPages,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, max-age=15, stale-while-revalidate=30",
        },
      },
    );
  } catch (err) {
    if (err instanceof BosConnectorError) {
      return NextResponse.json(
        { code: err.code, message: err.message },
        { status: err.status },
      );
    }
    return NextResponse.json(
      { code: "UNREACHABLE", message: "Gagal memuat katalog produk." },
      { status: 503 },
    );
  }
}
