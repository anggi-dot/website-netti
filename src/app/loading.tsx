import { NettiWordmarkLoader } from "@/components/BrandSplashLoader";

export default function Loading() {
  return (
    <div className="netti-route-loading" role="status" aria-live="polite">
      <NettiWordmarkLoader label="Netti" />
    </div>
  );
}
