import crypto from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { captureServerError, redactSensitiveMeta } from "./error-tracker";
import { createStorefrontOrder } from "../../../netti-bos/src/connectors/website/order-service";
import { handleMidtransWebhook } from "../../../netti-bos/src/connectors/website/webhook-service";
import { InMemorySyntheticStorefrontRepository } from "../../../netti-bos/src/connectors/website/repository";
import type { BiteshipAdapter } from "../../../netti-bos/src/connectors/website/biteship-adapter";
import type { MidtransAdapter } from "../../../netti-bos/src/connectors/website/midtrans-adapter";

function buildTestHarness(options: {
  initialStock: number;
  voucherMaxQuota?: number;
  failSnap?: boolean;
}) {
  const repo = new InMemorySyntheticStorefrontRepository();
  repo.seedSku(
    {
      skuId: "sku-moell-1",
      code: "ML-BLT080",
      kind: "PRODUCT",
      name: "Moell Moist Skin Body Lotion 80gr",
      variantLabel: "80gr",
      brand: "Moell",
      category: "Skincare Bayi",
      description: null,
      saleStatus: "AKTIF",
      sellOnline: true,
      weightGrams: 120,
      websitePrice: 44000,
      authoritativeHpp: "25000",
      marketplaceMinPrice: "40000",
      supplierId: null,
      safetyBuffer: 0,
      images: [],
    },
    options.initialStock,
  );

  if (options.voucherMaxQuota !== undefined) {
    repo.seedPromotion({
      id: "promo-limited-1",
      code: "FLASH10",
      name: "Flash Voucher Terbatas",
      channel: "WEBSITE",
      type: "FIXED_AMOUNT",
      scope: "CART",
      amount: 10000,
      minPurchaseAmount: 30000,
      maxQuota: options.voucherMaxQuota,
      active: true,
      startDate: null,
      endDate: null,
    });
  }

  const biteshipAdapter: BiteshipAdapter = {
    getRates: async () => [
      {
        method: "REGULAR",
        courierCode: "jne",
        serviceName: "JNE REG",
        cost: 12000,
        estimatedDays: "2-3 hari",
      },
    ],
  };

  const serverKey = "SB-Mid-server-reliability-test-key";
  const midtransAdapter: MidtransAdapter = {
    serverKey,
    createSnapTransaction: async ({ orderNo }) => {
      if (options.failSnap) {
        throw new Error("MIDTRANS_GATEWAY_TIMEOUT");
      }
      return {
        snapToken: `snap-${orderNo}`,
        redirectUrl: `https://app.sandbox.midtrans.com/snap/v2/vtweb/${orderNo}`,
        expiresAt: new Date(Date.now() + 30 * 60_000),
      };
    },
  };

  return { repo, biteshipAdapter, midtransAdapter, serverKey };
}

function signMidtrans(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  serverKey: string;
}) {
  return crypto
    .createHash("sha512")
    .update(`${params.orderId}${params.statusCode}${params.grossAmount}${params.serverKey}`, "utf8")
    .digest("hex");
}

describe("Reliability: Atomic Stock, Voucher Quota, Rollback & Webhook Idempotency", () => {
  it("prevents overselling when 10 concurrent checkouts compete for 2 remaining stock units", async () => {
    const { repo, biteshipAdapter, midtransAdapter } = buildTestHarness({ initialStock: 2 });

    const attempts = Array.from({ length: 10 }, (_, idx) =>
      createStorefrontOrder(
        { repo, biteshipAdapter, midtransAdapter },
        {
          requestId: crypto.randomUUID(),
          customer: {
            name: `Bunda Concurrent ${idx}`,
            whatsapp: `0812345678${String(idx).padStart(2, "0")}`,
            address: "Ambil di Toko (Store Pickup)",
          },
          shipping: {
            method: "PICKUP",
            courierCode: "STORE_PICKUP",
            serviceName: "Ambil di Toko",
            cost: 0,
          },
          items: [{ skuCode: "ML-BLT080", qty: 1 }],
        },
      ),
    );

    const results = await Promise.allSettled(attempts);
    const succeeded = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(succeeded).toHaveLength(2);
    expect(rejected).toHaveLength(8);
    expect(await repo.getActiveReservedQty("sku-moell-1")).toBe(2);
  });

  it("prevents voucher double-claim under concurrent checkouts when maxQuota = 1", async () => {
    const { repo, biteshipAdapter, midtransAdapter } = buildTestHarness({
      initialStock: 20,
      voucherMaxQuota: 1,
    });

    const attempts = Array.from({ length: 6 }, (_, idx) =>
      createStorefrontOrder(
        { repo, biteshipAdapter, midtransAdapter },
        {
          requestId: crypto.randomUUID(),
          customer: {
            name: `Bunda Voucher ${idx}`,
            whatsapp: `0812999900${String(idx).padStart(2, "0")}`,
            address: "Ambil di Toko (Store Pickup)",
          },
          shipping: {
            method: "PICKUP",
            courierCode: "STORE_PICKUP",
            serviceName: "Ambil di Toko",
            cost: 0,
          },
          voucherCode: "FLASH10",
          items: [{ skuCode: "ML-BLT080", qty: 1 }],
        },
      ),
    );

    const results = await Promise.allSettled(attempts);
    const succeeded = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(succeeded).toHaveLength(1);
    expect(rejected).toHaveLength(5);
  });

  it("rolls back stock reservation, voucher quota, and draft order cleanly when Midtrans Snap fails", async () => {
    const { repo, biteshipAdapter, midtransAdapter } = buildTestHarness({
      initialStock: 1,
      voucherMaxQuota: 1,
      failSnap: true,
    });

    const failedRequestId = crypto.randomUUID();
    await expect(
      createStorefrontOrder(
        { repo, biteshipAdapter, midtransAdapter },
        {
          requestId: failedRequestId,
          customer: {
            name: "Bunda Rollback",
            whatsapp: "081234567890",
            address: "Ambil di Toko (Store Pickup)",
          },
          shipping: {
            method: "PICKUP",
            courierCode: "STORE_PICKUP",
            serviceName: "Ambil di Toko",
            cost: 0,
          },
          voucherCode: "FLASH10",
          items: [{ skuCode: "ML-BLT080", qty: 1 }],
        },
      ),
    ).rejects.toThrow("MIDTRANS_GATEWAY_TIMEOUT");

    // Stock reservation, draft order, and voucher quota MUST all be cleanly rolled back
    expect(await repo.getActiveReservedQty("sku-moell-1")).toBe(0);
    expect(await repo.findOrderByRequestId(failedRequestId)).toBeNull();
    expect(repo.voucherClaims.get("FLASH10")?.size ?? 0).toBe(0);
  });

  it("handles duplicate Midtrans settlement webhooks idempotently without double stock deduction, CashBook, or referral credit", async () => {
    const { repo, biteshipAdapter, midtransAdapter, serverKey } = buildTestHarness({
      initialStock: 5,
    });

    const created = await createStorefrontOrder(
      { repo, biteshipAdapter, midtransAdapter },
      {
        requestId: crypto.randomUUID(),
        customer: {
          name: "Bunda Webhook",
          whatsapp: "081234567899",
          address: "Ambil di Toko (Store Pickup)",
        },
        shipping: {
          method: "PICKUP",
          courierCode: "STORE_PICKUP",
          serviceName: "Ambil di Toko",
          cost: 0,
        },
        items: [{ skuCode: "ML-BLT080", qty: 2 }],
        ...({ referralAlias: "bunda_rina" } as Record<string, unknown>),
      },
    );

    const grossAmount = `${created.data.totalAmount}.00`;
    const payload = {
      order_id: created.data.orderNo,
      status_code: "200",
      gross_amount: grossAmount,
      transaction_status: "settlement",
      payment_type: "qris",
      transaction_id: "midtrans-tx-evt-001",
      signature_key: signMidtrans({
        orderId: created.data.orderNo,
        statusCode: "200",
        grossAmount,
        serverKey,
      }),
    };

    // Fire 5 duplicate webhooks simultaneously + 1 sequential replay
    const burst = await Promise.all(
      Array.from({ length: 5 }, () =>
        handleMidtransWebhook({ repo, midtransAdapter }, payload),
      ),
    );
    const replay = await handleMidtransWebhook({ repo, midtransAdapter }, payload);

    const freshProcessed = burst.filter((r) => !r.duplicate);
    const duplicates = burst.filter((r) => r.duplicate);

    expect(freshProcessed).toHaveLength(1);
    expect(duplicates).toHaveLength(4);
    expect(replay.duplicate).toBe(true);

    // Stock deducted EXACTLY ONCE (5 - 2 = 3), CashBook ONCE, referral credit ONCE
    expect(await repo.getUtmBalance("sku-moell-1")).toBe(3);
    expect(repo.stockMovements).toHaveLength(1);
    expect(repo.cashBookEntries).toHaveLength(1);
    expect(repo.referralCredits).toHaveLength(1);
    expect(repo.referralCredits[0]?.alias).toBe("bunda_rina");
  });

  it("redacts secrets, tokens, cookies, and PII in structured error tracker logs", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const redacted = redactSensitiveMeta({
      orderNo: "SO-WEB-001",
      authorization: "Bearer super-secret",
      whatsapp: "081234567890",
      nested: { signature_key: "abc123", safeCount: 2 },
    }) as Record<string, unknown>;

    expect(redacted.orderNo).toBe("SO-WEB-001");
    expect(redacted.authorization).toBe("[REDACTED]");
    expect(redacted.whatsapp).toBe("[REDACTED]");
    expect((redacted.nested as Record<string, unknown>).signature_key).toBe("[REDACTED]");
    expect((redacted.nested as Record<string, unknown>).safeCount).toBe(2);

    const entry = captureServerError({
      area: "test_area",
      code: "TEST_ERR",
      error: new Error("Simulated failure"),
      meta: { cookie: "secret=1", itemCount: 3 },
    });
    expect(entry.errorId).toMatch(/^err-[0-9a-f]{12}$/);
    expect(entry.meta.cookie).toBe("[REDACTED]");
    expect(entry.meta.itemCount).toBe(3);
    spy.mockRestore();
  });
});
