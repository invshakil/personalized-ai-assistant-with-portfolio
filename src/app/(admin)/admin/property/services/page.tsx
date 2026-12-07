import { Suspense } from "react";
import ServicesPage from "./ServicesPage";

export const metadata = { title: "Add-On Services" };

export default function Page() {
  // The revenue period lives in the URL (useSearchParams), which needs a Suspense boundary.
  return (
    <Suspense>
      <ServicesPage />
    </Suspense>
  );
}
