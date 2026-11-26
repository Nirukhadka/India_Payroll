import { redirect } from "next/navigation";

export default function AdminLoansRedirect() {
  redirect("/admin/payroll/loans");
}
