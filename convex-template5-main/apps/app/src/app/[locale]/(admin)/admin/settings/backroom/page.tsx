import { redirect } from "next/navigation";

export default function SysAdminBackroomRedirect() {
  redirect("/admin/backroom/update-employee-info");
}
