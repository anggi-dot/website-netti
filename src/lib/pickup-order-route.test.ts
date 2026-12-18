import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST as ordersPOST } from "../app/api/storefront/orders/route";
import { POST as quotePOST } from "../app/api/storefront/shipping/quote/route";
import { resetMemoryRateLimiterForTests } from "./rate-limit";

const mocks = vi.hoisted(() => ({
  createStorefrontOrder: vi.fn(),
  fetchShippingQuote: vi.fn(),
}));

vi.mock("@/lib/bos-client", () => ({
  createStorefrontOrder: mocks.createStorefrontOrder,
  fetchShippingQuote: mocks.fetchShippingQuote,
  BosConnectorError: class BosConnectorError extends Error {
    code: string;
    status: number;
    constructor(code: string, message: string, status = 503) {
      super(message);
      this.code = code;
      this.status = status;
    }
  },
}));

const pickupOrderBody = {
  requestId: "pickup-route-test-0001",
  customer: {
    name: "Bunda Pickup",
    whatsapp: "081234567890",
    notes: "Ambil sore",
  },
  shipping: {
    method: "PICKUP",
    courierCode: "STORE_PICKUP",
    serviceName: "Ambil di Toko — Playforia Lantai 2 (Baby Shop by Netti)",
    cost: 0,
  },
  items: [{ skuCode: "MOELL-100", qty: 1 }],
  legalConsent: {
    termsAccepted: true,
    privacyAccepted: true,
    marketingOptIn: false,
  },
};

beforeEach(() => {
  resetMemoryRateLimiterForTests();
  mocks.createStorefrontOrder.mockReset();
  mocks.fetchShippingQuote.mockReset();
});

describe("Pickup order payload sent to Netti BOS", () => {
  it("keeps pickup at Rp 0 and stores the Playforia Lantai 2 location in the BOS address", async () => {
    mocks.createStorefrontOrder.mockResolvedValue({
      orderNo: "ORD-PICKUP-0001",
      status: "PENDING_PAYMENT",
      totalAmount: 50_000,
    });

    const request = new NextRequest("http://127.0.0.1:3001/api/storefront/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(pickupOrderBody),
    });

    const response = await ordersPOST(request);

    expect(response.status).toBe(201);
    expect(mocks.createStorefrontOrder).toHaveBeenCalledTimes(1);

    const payload = mocks.createStorefrontOrder.mock.calls[0][0] as {
      customer: { address?: string };
      shipping: { method: string; cost: number };
    };

    expect(payload.shipping.method).toBe("PICKUP");
    expect(payload.shipping.cost).toBe(0);
    expect(payload.customer.address).toContain("Playforia Lantai 2");
    expect(payload.customer.address).toContain("Baby Shop by Netti");
    expect(payload.customer.address).not.toContain("NEXT_PUBLIC_");
  });

  it("rejects PICKUP orders that try to send a non-zero shipping cost", async () => {
    const request = new NextRequest("http://127.0.0.1:3001/api/storefront/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...pickupOrderBody,
        requestId: "pickup-route-test-0002",
        shipping: { ...pickupOrderBody.shipping, cost: 10_000 },
      }),
    });

    const response = await ordersPOST(request);

    expect(response.status).toBe(400);
    expect(mocks.createStorefrontOrder).not.toHaveBeenCalled();
  });
});

describe("Shipping quote routing", () => {
  it("keeps PICKUP at Rp 0 with the Playforia Lantai 2 service label without calling BOS", async () => {
    const request = new NextRequest("http://127.0.0.1:3001/api/storefront/shipping/quote", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ method: "PICKUP", totalWeightGrams: 500 }),
    });

    const response = await quotePOST(request);
    const json = (await response.json()) as {
      options?: Array<{ method: string; cost: number; serviceName: string }>;
    };

    expect(response.status).toBe(200);
    expect(json.options?.[0]).toMatchObject({ method: "PICKUP", cost: 0 });
    expect(json.options?.[0]?.serviceName).toContain("Playforia Lantai 2");
    expect(mocks.fetchShippingQuote).not.toHaveBeenCalled();
  });

  it("still delegates INSTANT (GoSend/Grab) quotes to BOS", async () => {
    mocks.fetchShippingQuote.mockResolvedValue({
      options: [{ method: "INSTANT", courierCode: "GOSEND", serviceName: "GoSend Instant", cost: 18_000 }],
    });

    const request = new NextRequest("http://127.0.0.1:3001/api/storefront/shipping/quote", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        method: "INSTANT",
        totalWeightGrams: 500,
        destinationCity: "Tangerang Selatan",
        destinationAddress: "Jl. Contoh No. 1",
      }),
    });

    const response = await quotePOST(request);
    const json = (await response.json()) as { options?: Array<{ cost: number }> };

    expect(response.status).toBe(200);
    expect(mocks.fetchShippingQuote).toHaveBeenCalledWith(
      expect.objectContaining({ method: "INSTANT" }),
    );
    expect(json.options?.[0]?.cost).toBe(18_000);
  });
});
