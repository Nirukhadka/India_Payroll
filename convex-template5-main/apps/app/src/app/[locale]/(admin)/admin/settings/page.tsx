import { redirect } from "next/navigation";

export default function AdminSettingsRedirect() {
  redirect("/admin/system-settings/general/company-info");
}
