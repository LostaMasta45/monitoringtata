import type { Metadata } from "next";
import { AdminPreviewProvider } from "@/components/admin-preview-context";
import "@/app/cobaadmin2/v2-calm-teal.css";

export const metadata: Metadata = {
  title: { default: "Dashboard Admin | AJM", template: "%s | AJM Admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminPreviewProvider prefix="/w" variant="calm-teal">{children}</AdminPreviewProvider>;
}
