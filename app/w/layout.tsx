import type { Metadata } from "next";
import { AdminPreviewProvider } from "@/components/admin-preview-context";
import "@/app/cobaadmin2/v2-calm-teal.css";
import "@/app/cobaadmin3/v3-calm-teal-curved.css";

export const metadata: Metadata = {
  title: { default: "Dashboard Admin | AJM", template: "%s | AJM Admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminPreviewProvider prefix="/w" variant="calm-teal">
      <div data-v3-curved="true" className="min-h-svh w-full">
        {children}
      </div>
    </AdminPreviewProvider>
  );
}
