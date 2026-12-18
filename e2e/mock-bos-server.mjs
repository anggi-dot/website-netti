import http from "node:http";

const PORT = Number(process.env.E2E_MOCK_BOS_PORT || 3100);

const PRODUCTS = [
  {
    code: "E2E-001",
    name: "Sabun Mandi Bayi E2E",
    brand: "Netti",
    category: "Perawatan Bayi",
    price: 50000,
    weightGrams: 250,
    availableQty: 12,
    stockStatus: "AVAILABLE",
    isBundle: false,
    thumbnailUrl: "/banners/hero-skincare.webp",
  },
  {
    code: "E2E-002",
    name: "Sampo Bayi Lembut E2E",
    brand: "Netti",
    category: "Perawatan Bayi",
    price: 42000,
    weightGrams: 220,
    availableQty: 8,
    stockStatus: "AVAILABLE",
    isBundle: false,
    thumbnailUrl: "/banners/hero-skincare.webp",
  },
  {
    code: "E2E-003",
    name: "Bedak Bayi Ekstrak E2E",
    brand: "Netti",
    category: "Perawatan Bayi",
    price: 28000,
    weightGrams: 120,
    availableQty: 2,
    stockStatus: "LIMITED",
    isBundle: false,
    thumbnailUrl: "/banners/hero-skincare.webp",
  },
  {
    code: "E2E-004",
    name: "Botol Susu Anti Kolik E2E",
    brand: "Netti",
    category: "Makan & Minum",
    price: 65000,
    weightGrams: 300,
    availableQty: 6,
    stockStatus: "AVAILABLE",
    isBundle: false,
    thumbnailUrl: "/banners/hero-bundle.webp",
  },
  {
    code: "E2E-005",
    name: "Dot Silikon Lembut E2E",
    brand: "Netti",
    category: "Makan & Minum",
    price: 35000,
    weightGrams: 80,
    availableQty: 10,
    stockStatus: "AVAILABLE",
    isBundle: false,
    thumbnailUrl: "/banners/hero-bundle.webp",
  },
  {
    code: "E2E-006",
    name: "Paket Mandi Bayi Hemat E2E",
    brand: "Netti",
    category: "Paket Hemat",
    price: 99000,
    weightGrams: 600,
    availableQty: 4,
    stockStatus: "AVAILABLE",
    isBundle: true,
    thumbnailUrl: "/banners/hero-bundle.webp",
  },
];

const VOUCHERS = [
  {
    id: "e2e-voucher-1",
    code: "E2E-PROMO",
    name: "Voucher Uji E2E",
    type: "VOUCHER_RP",
    minSpendRp: 1000,
    maxSubsidyCapRp: 5000,
    discountValue: 5000,
  },
];

const CATEGORIES = Array.from(new Set(PRODUCTS.map((item) => item.category)));
const BRANDS = Array.from(new Set(PRODUCTS.map((item) => item.brand)));

function buildCatalog(query) {
  let items = PRODUCTS.slice();
  const q = (query.get("q") || "").trim().toLowerCase();
  if (q) {
    items = items.filter((item) =>
      `${item.name} ${item.brand} ${item.category}`.toLowerCase().includes(q),
    );
  }
  const category = (query.get("category") || "").trim().toLowerCase();
  if (category) {
    items = items.filter((item) => item.category.toLowerCase() === category);
  }
  const brand = (query.get("brand") || "").trim().toLowerCase();
  if (brand) {
    items = items.filter((item) => item.brand.toLowerCase() === brand);
  }
  if (query.get("inStockOnly") === "true") {
    items = items.filter((item) => item.availableQty > 0);
  }
  if (query.get("bundle") === "true") {
    items = items.filter((item) => item.isBundle);
  }
  const minPrice = Number(query.get("minPrice"));
  if (Number.isFinite(minPrice) && minPrice > 0) {
    items = items.filter((item) => item.price >= minPrice);
  }
  const maxPrice = Number(query.get("maxPrice"));
  if (Number.isFinite(maxPrice) && maxPrice > 0) {
    items = items.filter((item) => item.price <= maxPrice);
  }

  return {
    items,
    categories: CATEGORIES,
    brands: BRANDS.map((name, index) => ({
      name,
      logoUrl: null,
      bannerUrl: null,
      isFeatured: index === 0,
      sortOrder: index + 1,
    })),
    banners: [],
    websiteBanners: [],
    liveStream: null,
    layoutSections: [],
    popupConfig: null,
    promoVouchers: VOUCHERS,
    referralProgram: { commissionPct: 2, cookieDays: 14 },
    storeProfile: {
      storeName: "Baby Shop by Netti",
      tagline: "Caring for Every Step",
      address: null,
      phone: null,
      email: null,
    },
    total: items.length,
    syncedAt: new Date().toISOString(),
  };
}

function productDetail(code) {
  const summary = PRODUCTS.find((item) => item.code === code);
  if (!summary) return null;
  return {
    ...summary,
    description: "Produk uji E2E dari mock BOS lokal.",
    images: [
      {
        url: summary.thumbnailUrl,
        thumbUrl: summary.thumbnailUrl,
        alt: summary.name,
        isPrimary: true,
      },
    ],
    variants: [
      {
        skuCode: summary.code,
        label: "Standar",
        price: summary.price,
        weightGrams: summary.weightGrams,
        availableQty: summary.availableQty,
        stockStatus: summary.stockStatus,
      },
    ],
    bundleComponents: [],
  };
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || "/", `http://127.0.0.1:${PORT}`);

  if (url.pathname === "/health") {
    sendJson(res, 200, { ok: true });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/storefront/catalog") {
    sendJson(res, 200, buildCatalog(url.searchParams));
    return;
  }

  if (req.method === "GET" && url.pathname.startsWith("/api/storefront/products/")) {
    const code = decodeURIComponent(url.pathname.slice("/api/storefront/products/".length));
    const detail = productDetail(code);
    if (!detail) {
      sendJson(res, 404, { error: "NOT_FOUND", message: "Produk uji tidak ditemukan." });
      return;
    }
    sendJson(res, 200, detail);
    return;
  }

  sendJson(res, 404, { error: "NOT_FOUND", message: `Mock BOS: ${req.method} ${url.pathname}` });
});

server.listen(PORT, "127.0.0.1", () => {
  // eslint-disable-next-line no-console
  console.log(`[e2e] mock BOS listening on http://127.0.0.1:${PORT}`);
});

function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500).unref();
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
