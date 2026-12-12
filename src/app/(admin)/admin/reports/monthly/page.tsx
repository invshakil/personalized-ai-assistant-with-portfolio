import { Suspense } from "react";
import MonthlyBriefPage from "./MonthlyBriefPage";

export const metadata = { title: "Monthly brief" };

export default function Page() {
  // The month lives in the URL (useSearchParams), which needs a Suspense boundary.
  return (
    <Suspense>
      <MonthlyBriefPage />
    </Suspense>
  );
}
