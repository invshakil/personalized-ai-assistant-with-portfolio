import { redirect } from "next/navigation";

// The Reports group lands on the Monthly brief, the one report that covers everything.
export default function Page() {
  redirect("/admin/reports/monthly");
}
