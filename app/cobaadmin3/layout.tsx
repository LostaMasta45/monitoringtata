import type { Metadata } from "next";
import { AdminPreviewProvider } from "@/components/admin-preview-context";
import "@/app/cobaadmin2/v2-calm-teal.css";
import "./v3-calm-teal-curved.css";

export const metadata: Metadata = {
  title: { default: "AJM Admin · V3 Calm Teal Curved", template: "%s | AJM V3 Calm Teal" },
  robots: { index: false, follow: false },
};

export default function CobaAdmin3RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminPreviewProvider prefix="/cobaadmin3" variant="calm-teal">
      <div data-v3-curved="true" className="min-h-svh w-full">
        {children}
      </div>
    </AdminPreviewProvider>
  );
}
