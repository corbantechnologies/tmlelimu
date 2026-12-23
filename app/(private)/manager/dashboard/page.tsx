import { redirect } from "next/navigation";

/** The overview moved to Places. Kept so that old links and bookmarks work. */
export default function DashboardPage() {
  redirect("/home");
}
