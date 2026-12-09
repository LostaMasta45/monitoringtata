"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight, LockKeyhole } from "lucide-react";
import { ThemeToggle } from "@/components/appearance";
import { PublicSyncBadge } from "@/components/public-sync";

const sections = [
  { id: "ringkasan", label: "Ikhtisar" },
  { id: "proyek", label: "Pekerjaan" },
  { id: "plant", label: "Lokasi" },
];

export function V2ProgressShell({ children, workspaceName, slug, revision, homeHref = "/cobaprogress2", loginHref = "/cobalogin2" }: { children: React.ReactNode; workspaceName: string; slug: string; revision: number; homeHref?: string; loginHref?: string }) {
  const pathname = usePathname();
  const [active, setActive] = useState("ringkasan");
  const detail = pathname.includes("/projects/");
  const selected = detail ? "proyek" : active;
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
    }, { rootMargin: "-20% 0px -55% 0px", threshold: 0 });
    sections.forEach(section => { const element = document.getElementById(section.id); if (element) observer.observe(element); });
    return () => observer.disconnect();
  }, [pathname]);

  return <div className="v2-client-portal">
    <a href="#v2-public-main" className="v2-skip-link">Lewati ke konten</a>
    <header className="v2-client-header"><div className="v2-client-header-inner">
      <Link href={homeHref} className="v2-client-brand"><span className="v2-client-mark"><svg viewBox="0 0 18 18" width="20" height="20" aria-hidden="true"><path d="M9 2L16.5 16H12.6L9 9L5.4 16H1.5Z" fill="currentColor" /></svg></span><span><strong>{workspaceName}</strong><small>RUANG PROGRES</small></span></Link>
      <nav className="v2-client-navigation" aria-label="Bagian portal">{sections.map(({ id, label }, index) => <Link key={id} href={detail ? homeHref + "#" + id : "#" + id} onClick={() => setActive(id)} aria-current={selected === id ? "location" : undefined}><span className="v2-client-nav-index">0{index + 1}</span>{label}</Link>)}</nav>
      <div className="v2-client-header-actions"><PublicSyncBadge slug={slug} initialRevision={revision} /><ThemeToggle /><Link href={loginHref} className="v2-client-team-link"><LockKeyhole size={14} /><span>Masuk tim</span><ArrowUpRight size={13} /></Link></div>
    </div></header>
    <main id="v2-public-main" tabIndex={-1} className="v2-client-main">{children}</main>
    <footer className="v2-client-footer"><Link href={homeHref}><span className="v2-client-footer-dot" />{workspaceName}</Link><span>Ruang progres proyek · Akses hanya baca</span><Link href={loginHref}>Ruang kerja tim <ArrowUpRight size={13} /></Link></footer>
  </div>;
}
