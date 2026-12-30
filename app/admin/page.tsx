import type { Metadata } from "next";
import AdminDashboard from "./admin-dashboard";

export const metadata: Metadata = {
  title: "Editorial admin",
  robots: { index: false, follow: false, noarchive: true },
};

export default function AdminPage() {
  return <AdminDashboard />;
}
