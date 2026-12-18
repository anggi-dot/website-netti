import { afterEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST as adminLoginPOST } from "../app/api/admin/auth/session/route";
import { resetMemoryRateLimiterForTests } from "./rate-limit";

const prevSecret = process.env.WEBSITE_ADMIN_API_SECRET;
const prevRequire = process.env.REQUIRE_ADMIN_AUTH;

afterEach(() => {
  if (prevSecret === undefined) delete process.env.WEBSITE_ADMIN_API_SECRET;
  else process.env.WEBSITE_ADMIN_API_SECRET = prevSecret;
  if (prevRequire === undefined) delete process.env.REQUIRE_ADMIN_AUTH;
  else process.env.REQUIRE_ADMIN_AUTH = prevRequire;
  resetMemoryRateLimiterForTests();
});

describe("Admin login fails closed without a configured secret", () => {
  it("returns 503 AUTH_NOT_CONFIGURED instead of issuing a development session", async () => {
    delete process.env.WEBSITE_ADMIN_API_SECRET;
    delete process.env.REQUIRE_ADMIN_AUTH;
    resetMemoryRateLimiterForTests();

    const request = new NextRequest("http://127.0.0.1:3001/api/admin/auth/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ secret: "any-value" }),
    });

    const response = await adminLoginPOST(request);
    const json = (await response.json()) as { code?: string };

    expect(response.status).toBe(503);
    expect(json.code).toBe("AUTH_NOT_CONFIGURED");
    expect(response.headers.get("set-cookie")).toBeNull();
  });
});
