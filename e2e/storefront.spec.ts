import { test, expect, type Locator, type Page } from "@playwright/test";

const CART_KEY = "netti_storefront_cart_v1";
const WELCOME_SEEN_KEY = "netti_welcome_modal_seen_v1";

const CART_ITEM = {
  productCode: "E2E-001",
  skuCode: "E2E-001",
  name: "Sabun Mandi Bayi E2E",
  variantLabel: "Standar",
  brand: "Netti",
  price: 50_000,
  weightGrams: 250,
  qty: 1,
  maxQty: 12,
  thumbnailUrl: "/banners/hero-skincare.webp",
};

async function preparePage(page: Page, withCart = true) {
  await page.addInitScript(
    ({ cartKey, seenKey, cart }) => {
      try {
        window.sessionStorage.setItem(seenKey, "1");
        if (cart) window.localStorage.setItem(cartKey, JSON.stringify(cart));
      } catch {
        // Storage is best-effort in E2E.
      }
    },
    { cartKey: CART_KEY, seenKey: WELCOME_SEEN_KEY, cart: withCart ? [CART_ITEM] : null },
  );
}

async function expectNoHorizontalOverflow(page: Page, label: string) {
  const metrics = await page.evaluate(() => ({
    docScrollWidth: document.documentElement.scrollWidth,
    docClientWidth: document.documentElement.clientWidth,
    bodyScrollWidth: document.body.scrollWidth,
  }));

  expect(
    metrics.docScrollWidth,
    `${label}: documentElement scrollWidth > clientWidth`,
  ).toBeLessThanOrEqual(metrics.docClientWidth + 1);
  expect(
    metrics.bodyScrollWidth,
    `${label}: body scrollWidth > documentElement clientWidth`,
  ).toBeLessThanOrEqual(metrics.docClientWidth + 1);
}

async function expectBoxInViewport(page: Page, locator: Locator, label: string) {
  const box = await locator.first().boundingBox();
  const viewport = page.viewportSize();
  expect(box, `${label}: element has no bounding box`).not.toBeNull();
  expect(viewport, `${label}: viewport size is unknown`).not.toBeNull();
  expect(box!.x, `${label}: left edge is outside viewport`).toBeGreaterThanOrEqual(-1.5);
  expect(box!.x + box!.width, `${label}: right edge is outside viewport`).toBeLessThanOrEqual(
    viewport!.width + 1.5,
  );
}

test.beforeEach(async ({ page }) => {
  await preparePage(page, true);
});

test("storefront pages fit the viewport and checkout header/grid stay inside it", async ({
  page,
  viewport,
}) => {
  expect(viewport).not.toBeNull();
  const isMobile = viewport!.width < 768;

  await page.goto("/");
  await expect(page.locator(".product-card").first()).toBeVisible();

  await expectNoHorizontalOverflow(page, "home");
  await expectBoxInViewport(page, page.locator(".header-logo-morph"), "home header logo");

  const logoWidthBefore = await page
    .locator(".header-logo-morph")
    .evaluate((el) => getComputedStyle(el).width);
  await page.evaluate(() => window.scrollTo(0, 260));
  await page.waitForTimeout(250);
  const logoWidthAfter = await page
    .locator(".header-logo-morph")
    .evaluate((el) => getComputedStyle(el).width);

  expect(
    Math.abs(parseFloat(logoWidthAfter) - parseFloat(logoWidthBefore)),
    "logo width must not animate on scroll (GPU-only transform/opacity)",
  ).toBeLessThan(1);
  await expectBoxInViewport(
    page,
    page.locator(".header-logo-morph"),
    "home header logo after scroll",
  );
  await expectNoHorizontalOverflow(page, "home after scroll");

  const bottomNav = page.locator(".mobile-bottom-nav");
  if (isMobile) {
    await expect(bottomNav).toBeVisible();
    await expectBoxInViewport(page, bottomNav, "mobile bottom nav");
    const navBox = await bottomNav.boundingBox();
    expect(navBox!.y + navBox!.height).toBeLessThanOrEqual(viewport!.height + 1.5);
  } else {
    await expect(bottomNav).toBeHidden();
  }

  await page.goto("/katalog");
  await expect(page.locator(".product-card").first()).toBeVisible();
  await expectNoHorizontalOverflow(page, "katalog");

  await page.goto("/keranjang");
  await expect(page.getByText("Sabun Mandi Bayi E2E").first()).toBeVisible();
  await expectNoHorizontalOverflow(page, "keranjang");

  await page.goto("/checkout");
  await expect(page.locator("#checkout-name")).toBeVisible();
  await expectNoHorizontalOverflow(page, "checkout");

  const checkoutHeader = page.locator(".header-checkout-row");
  await expect(checkoutHeader).toBeVisible();
  await expectBoxInViewport(page, checkoutHeader, "checkout header");
  await expectBoxInViewport(page, page.locator(".header-checkout-row .header-menu-trigger"), "checkout header menu");

  const firstGrid = page.locator(".checkout-field-grid").first();
  await expect(firstGrid).toBeVisible();
  await expectBoxInViewport(page, firstGrid, "checkout city/postal grid");
  await expectBoxInViewport(page, page.locator("#checkout-city"), "checkout city field");
  await expectBoxInViewport(page, page.locator("#checkout-postal"), "checkout postal field");
  await expectNoHorizontalOverflow(page, "checkout with address grid");
});

test("pickup shows Playforia Lantai 2 and Rp 0, and voucher validation uses the BOS API", async ({
  page,
}) => {
  await page.goto("/checkout");
  await expect(page.locator("#checkout-name")).toBeVisible();
  await expectNoHorizontalOverflow(page, "checkout before pickup");

  await page.getByRole("button", { name: /Ambil di Toko \(Store Pickup\)/i }).click();

  const pickupCard = page.locator(".pickup-info-card");
  await expect(pickupCard).toBeVisible();
  await expect(pickupCard).toContainText("Playforia Lantai 2 (Baby Shop by Netti)");
  await expect(pickupCard).toContainText("Rp 0");
  await expect(page.locator("#checkout-address")).toHaveCount(0);

  const shippingRow = page.locator(".summary-row").filter({ hasText: "Ongkos kirim" });
  await expect(shippingRow).toContainText("Rp 0");
  await expectNoHorizontalOverflow(page, "checkout after pickup");

  const voucherResponsePromise = page.waitForResponse(
    (response) =>
      response.url().includes("/api/storefront/voucher/validate") &&
      response.request().method() === "POST",
  );
  await page.locator("#checkout-voucher").fill("E2E-PROMO");
  const voucherResponse = await voucherResponsePromise;

  expect(voucherResponse.status()).toBe(200);
  const requestBody = voucherResponse.request().postDataJSON() as {
    code: string;
    subtotal: number;
  };
  expect(requestBody.code).toBe("E2E-PROMO");
  expect(requestBody.subtotal).toBe(50_000);

  const responseJson = (await voucherResponse.json()) as {
    valid: boolean;
    voucher?: { code: string; name: string; type: string };
  };
  expect(responseJson.valid).toBe(true);
  expect(responseJson.voucher?.code).toBe("E2E-PROMO");

  const feedback = page.locator(".input-feedback.ok").filter({ hasText: "E2E-PROMO valid" });
  await expect(feedback).toContainText("E2E-PROMO valid");
  await expect(feedback).toContainText("Estimasi potongan");
  await expect(page.locator("#checkout-voucher")).toHaveValue("E2E-PROMO");
  await expectNoHorizontalOverflow(page, "checkout after voucher validation");
});

test("product detail sticky CTA stays above the mobile bottom nav and is hidden on desktop", async ({
  page,
  viewport,
}) => {
  const isMobile = viewport!.width < 768;

  await page.goto("/produk/E2E-001");
  await expect(page.getByText("Sabun Mandi Bayi E2E").first()).toBeVisible();
  await expectNoHorizontalOverflow(page, "product detail");

  const stickyCta = page.locator(".sticky-mobile-cta");
  const bottomNav = page.locator(".mobile-bottom-nav");

  if (isMobile) {
    await expect(stickyCta).toBeVisible();
    await expect(bottomNav).toBeVisible();
    await expectBoxInViewport(page, stickyCta, "product sticky CTA");
    await expectBoxInViewport(page, bottomNav, "product bottom nav");

    const ctaBox = await stickyCta.boundingBox();
    const navBox = await bottomNav.boundingBox();
    expect(ctaBox).not.toBeNull();
    expect(navBox).not.toBeNull();
    expect(ctaBox!.y + ctaBox!.height, "sticky CTA must sit above MobileBottomNav").toBeLessThanOrEqual(
      navBox!.y + 1.5,
    );
  } else {
    await expect(stickyCta).toBeHidden();
    await expect(bottomNav).toBeHidden();
  }
});

test("mitra referral generator and member loyalty state stay responsive and honest", async ({
  page,
}) => {
  await page.goto("/mitra-referral");
  await expect(
    page.getByRole("heading", { name: /Mitra Referral Baby Shop by Netti/i }),
  ).toBeVisible();
  await expectNoHorizontalOverflow(page, "mitra referral");

  await page.locator("#referral-alias").fill("Bunda_Rina!");
  await expect(page.locator("#referral-alias")).toHaveValue("bunda_rina");
  await expect(page.locator("#referral-link")).toHaveValue("https://netti.id/?ref=bunda_rina");

  const copyButton = page.getByRole("button", { name: /Salin tautan/i });
  await expect(copyButton).toBeEnabled();
  await expectBoxInViewport(page, copyButton, "referral copy button");
  const copyBox = await copyButton.boundingBox();
  expect(copyBox).not.toBeNull();
  expect(copyBox!.width).toBeGreaterThanOrEqual(44);
  expect(copyBox!.height).toBeGreaterThanOrEqual(44);

  await expect(page.getByText("Belum tersedia").first()).toBeVisible();
  await expectNoHorizontalOverflow(page, "mitra referral with generated link");

  await page.goto("/member");
  await expect(
    page.getByRole("heading", { name: /Status Poin & Tier Netti Club/i }),
  ).toBeVisible();
  const loyaltyPanel = page.locator(".loyalty-availability-panel");
  await expect(loyaltyPanel).toContainText("belum tersedia");
  await expect(loyaltyPanel).toContainText("Menunggu endpoint BOS");
  await expectNoHorizontalOverflow(page, "member loyalty availability");
});
