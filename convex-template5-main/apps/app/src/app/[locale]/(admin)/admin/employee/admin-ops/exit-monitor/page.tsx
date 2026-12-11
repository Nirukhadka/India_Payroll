import { redirect } from "next/navigation";

export default function ExitMonitorPage() {
  redirect("/admin/employee/admin-ops/offboarding");
}
