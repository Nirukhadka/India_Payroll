import { redirect } from "next/navigation";

export default function SystemSettingsIndexRedirect() {
  redirect("/admin/system-settings/general/company-info");
}
