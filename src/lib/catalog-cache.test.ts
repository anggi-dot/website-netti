import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchStorefrontCatalog } from "./bos-client";

beforeEach(() => {
  vi.stubEnv("NETTI_BOS_API_URL", "https://bos.example.test");
  vi.stubEnv("NETTI_BOS_API_KEY", "test-storefront-key");
  vi.stubEnv("NETTI_BOS_HMAC_SECRET", "test-hmac-secret");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Catalog fetch caching and dedupe", () => {
  it("shares concurrent filtered requests and caches each filter key for 15 seconds", async () => {
    let calls = 0;
    const fetchMock = vi.fn(async () => {
      calls += 1;
      return new Response(
        JSON.stringify({
          items: [
            {
              code: "CACHE-1",
              name: "Produk Cache",
              brand: "Netti",
              category: "Skincare",
              price: 25_000,
              weightGrams: 100,
              availableQty: 2,
              stockStatus: "LIMITED",
              isBundle: false,
            },
          ],
          categories: ["Skincare"],
          brands: [],
          banners: [],
          total: 1,
          syncedAt: "2026-12-19T00:00:00.000Z",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const [first, second] = await Promise.all([
      fetchStorefrontCatalog({ category: "Skincare" }),
      fetchStorefrontCatalog({ category: "Skincare" }),
    ]);

    expect(calls).toBe(1);
    expect(first.items[0]?.code).toBe("CACHE-1");
    expect(second.items[0]?.code).toBe("CACHE-1");

    await fetchStorefrontCatalog({ category: "Skincare" });
    expect(calls).toBe(1);

    await fetchStorefrontCatalog({ category: "Bath" });
    expect(calls).toBe(2);
  });
});
