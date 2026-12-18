import { describe, expect, it } from "vitest";
import {
  buildPickupOrderAddress,
  DEFAULT_PICKUP_LOCATION_NAME,
  getPickupServiceLabel,
  isConfiguredBusinessValue,
} from "./legal-config";

describe("Pickup location consistency — Playforia Lantai 2", () => {
  it("uses the Playforia Lantai 2 fallback when no street address is configured", () => {
    const address = buildPickupOrderAddress({
      pickupLocationName: DEFAULT_PICKUP_LOCATION_NAME,
      address: "[Alamat Lengkap Toko Fisik — atur via NEXT_PUBLIC_STORE_ADDRESS]",
    });

    expect(address).toContain("Playforia Lantai 2");
    expect(address).toContain("Baby Shop by Netti");
    expect(address).not.toContain("NEXT_PUBLIC_");
    expect(address).not.toBe("Ambil di Toko (Store Pickup)");
  });

  it("appends a configured street address without inventing one", () => {
    const address = buildPickupOrderAddress({
      pickupLocationName: DEFAULT_PICKUP_LOCATION_NAME,
      address: "Jl. Contoh No. 1, Tangerang Selatan",
    });

    expect(address).toContain("Playforia Lantai 2");
    expect(address).toContain("Jl. Contoh No. 1, Tangerang Selatan");
  });

  it("builds a pickup service label containing the location name", () => {
    const label = getPickupServiceLabel({ pickupLocationName: DEFAULT_PICKUP_LOCATION_NAME });
    expect(label).toBe("Ambil di Toko — Playforia Lantai 2 (Baby Shop by Netti)");
  });

  it("treats empty values, placeholders, and env hints as unconfigured", () => {
    expect(isConfiguredBusinessValue("")).toBe(false);
    expect(isConfiguredBusinessValue("   ")).toBe(false);
    expect(isConfiguredBusinessValue("[Alamat toko belum diisi]")).toBe(false);
    expect(isConfiguredBusinessValue("Isi via NEXT_PUBLIC_STORE_ADDRESS")).toBe(false);
    expect(isConfiguredBusinessValue("Jl. Contoh No. 1")).toBe(true);
  });
});
