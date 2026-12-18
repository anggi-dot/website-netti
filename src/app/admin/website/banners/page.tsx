import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { fetchAdminBanners } from "@/lib/bos-client";
import {
  ADMIN_SESSION_COOKIE_NAME,
  verifyAdminCookieValue,
} from "@/lib/auth-security";
import { BannerCmsClient } from "@/components/admin/BannerCmsClient";
import type { WebsiteBannerDto } from "@/lib/banner-schema";
import { AdminQueryProvider } from "@/components/admin/AdminQueryProvider";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "CMS Banner Website — Baby Shop by Netti",
};

export default async function AdminWebsiteBannersPage() {
  const cookieStore = await cookies();
  const auth = verifyAdminCookieValue(cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value);
  if (!auth.authorized) {
    redirect("/admin/login?next=%2Fadmin%2Fwebsite%2Fbanners");
  }

  let initialBanners: WebsiteBannerDto[] = [];
  try {
    initialBanners = await fetchAdminBanners(true);
  } catch {
    initialBanners = [];
  }

  return (
    <AdminQueryProvider>
      <BannerCmsClient initialBanners={initialBanners} />
    </AdminQueryProvider>
  );
}
