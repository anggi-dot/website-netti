import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import {
  ADMIN_SESSION_COOKIE_NAME,
  isAdminAuthRequired,
  resolveSafeRedirectTarget,
  verifyAdminCookieValue,
} from "@/lib/auth-security";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Login Admin CMS — Baby Shop by Netti",
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    next?: string;
    returnTo?: string;
    redirect?: string;
    callbackUrl?: string;
  }>;
}) {
  const sp = await searchParams;
  const rawNext = sp.next ?? sp.returnTo ?? sp.redirect ?? sp.callbackUrl;
  const { safeUrl, rejected } = resolveSafeRedirectTarget(rawNext, {
    fallback: "/admin/website/banners",
  });

  if (!isAdminAuthRequired()) {
    redirect(safeUrl);
  }

  const cookieStore = await cookies();
  const existing = verifyAdminCookieValue(cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value);
  if (existing.authorized) {
    redirect(safeUrl);
  }

  return <AdminLoginClient safeNext={safeUrl} rejectedExternalNotice={rejected} />;
}
