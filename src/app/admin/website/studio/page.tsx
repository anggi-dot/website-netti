import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  ADMIN_SESSION_COOKIE_NAME,
  verifyAdminCookieValue,
} from "@/lib/auth-security";
import { readStudioConfig } from "@/lib/studio-store";
import { WebsiteStudioClient } from "@/components/admin/WebsiteStudioClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Website Studio CMS — Baby Shop by Netti",
};

export default async function AdminWebsiteStudioPage() {
  const cookieStore = await cookies();
  const auth = verifyAdminCookieValue(cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value);
  if (!auth.authorized) {
    redirect("/admin/login?next=%2Fadmin%2Fwebsite%2Fstudio");
  }

  const initialConfig = await readStudioConfig();
  return <WebsiteStudioClient initialConfig={initialConfig} />;
}
