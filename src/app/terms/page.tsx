import { permanentRedirect } from "next/navigation";

export default function LegacyTermsRedirectPage() {
  permanentRedirect("/legal/terms");
}
