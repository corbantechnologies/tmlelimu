import { redirect } from "next/navigation";

/** The library and the staff overview are one page now. */
export default function EmployeeSopsPage() {
  redirect("/employee/dashboard");
}
