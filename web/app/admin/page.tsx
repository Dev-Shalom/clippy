import { AdminDashboard } from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin · Clipply",
  description: "Clipply owner administration dashboard.",
};

export default function AdminPage() {
  return <AdminDashboard />;
}
