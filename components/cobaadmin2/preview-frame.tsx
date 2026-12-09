import "@/app/cobaadmin2/v2-calm-teal.css";
import "./preview-pages.css";

export function V2PreviewFrame({ children }: { children: React.ReactNode }) {
  return <div data-admin-preview="calm-teal" className="v2-preview">{children}</div>;
}
