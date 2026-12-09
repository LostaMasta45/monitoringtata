import { ArrowLeft, FilePenLine } from "lucide-react";
import { WorkspaceLink as Link } from "@/components/workspace-link";

export function FormPageHeader({ title, back }: { title: string; back: string }) {
  return <section className="preview-page-heading">
    <Link href={back} className="inline-flex w-fit items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground"><ArrowLeft aria-hidden="true" className="size-4" />Kembali ke PO</Link>
    <div className="preview-heading-copy"><span className="preview-page-icon"><FilePenLine aria-hidden="true" className="size-5" /></span><div><h1>{title}</h1><p>Lengkapi identitas, nilai, jadwal, dan dokumen PO. Tinjau sebelum menyimpan.</p></div></div>
  </section>;
}
