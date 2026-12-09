import type { Metadata } from "next";
import { AdminPreviewProvider } from "@/components/admin-preview-context";
import "./v2-calm-teal.css";

export const metadata: Metadata = {
  title: { default: "AJM Admin · V2 Calm Teal", template: "%s | AJM V2 Calm Teal" },
  robots: { index: false, follow: false },
};

export default function CobaAdmin2RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminPreviewProvider prefix="/cobaadmin2" variant="calm-teal">
      {children}
    </AdminPreviewProvider>
  );
}
