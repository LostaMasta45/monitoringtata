import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPreviewProvider } from "@/components/admin-preview-context";
import "./preview.css";

export const metadata: Metadata = {
  title: "Coba Admin · Graphite & Safety Amber",
  robots: { index: false, follow: false },
};

export default function AdminPreviewLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV !== "development") notFound();
  return <AdminPreviewProvider>{children}</AdminPreviewProvider>;
}
