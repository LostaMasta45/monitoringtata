import { V2PreviewFrame } from "@/components/cobaadmin2/preview-frame";
import "@/components/cobaadmin2/viewer-pages.css";

export default function PublicProgressLayout({ children }: { children: React.ReactNode }) {
  return <V2PreviewFrame>{children}</V2PreviewFrame>;
}
