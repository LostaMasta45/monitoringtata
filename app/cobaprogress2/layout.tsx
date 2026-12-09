import { V2PreviewFrame } from "@/components/cobaadmin2/preview-frame";
import "@/components/cobaadmin2/viewer-pages.css";

export const metadata = { title: { default: "Progres Proyek · AJM Preview", template: "%s | AJM Preview" }, robots: { index: false, follow: false } };

export default function ProgressPreviewLayout({ children }: { children: React.ReactNode }) {
  return <V2PreviewFrame>{children}</V2PreviewFrame>;
}
