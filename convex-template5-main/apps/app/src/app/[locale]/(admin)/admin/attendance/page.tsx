import { redirect } from "next/navigation";

export default function AdminAttendanceIndexPage() {
  redirect("/admin/attendance/daily-view");
}
