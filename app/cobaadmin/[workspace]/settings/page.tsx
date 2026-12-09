import { WorkspaceLink as Link } from "@/components/workspace-link";
import { Archive, Factory, Globe, Link2, Settings as SettingsIcon, ShieldCheck, Users } from "lucide-react";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Meter, TonedCard, formatShare, ratioOf } from "@/components/metric-display";
import { PublicViewerSettingsCard, SettingsActions, ShareWorkspace } from "@/components/settings-actions";
import { pageMember } from "@/lib/access";
import { getPlants } from "@/lib/project-queries";
import { role, urlFilters, uuid, type Search } from "@/lib/domain";

export default async function Settings({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ workspace }, raw] = await Promise.all([params, searchParams]);
  const path = "/cobaadmin/" + workspace;
  const member = await pageMember(workspace, path + "/settings", true);
  const [result, plants] = await Promise.all([
    member.db.rpc("list_members", { target: member.workspace.id }),
    getPlants(member),
  ]);
  if (result.error) throw new Error("Daftar anggota tidak dapat dimuat.");
  const members = z.array(z.object({ user_id: uuid, email: z.string(), role, created_at: z.string() })).parse(result.data);
  const admins = members.filter((item) => item.role === "admin").length;
  const viewers = members.length - admins;
  const activePlants = plants.filter((p) => p.active).length;

  return (
    <>
      <section className="preview-page-heading">
        <div className="preview-heading-main">
          <div className="preview-heading-copy"><span className="preview-page-icon"><SettingsIcon aria-hidden="true" className="size-5" /></span><div><h1>Pengaturan</h1><p>Atur portal publik, hak akses, dan data referensi {member.workspace.name}.</p></div></div>
          <Badge className={member.workspace.public_viewer_enabled ? "bg-paid-surface text-paid" : "bg-muted text-muted-foreground"} variant="secondary">Portal publik {member.workspace.public_viewer_enabled ? "aktif" : "nonaktif"}</Badge>
        </div>
        <nav className="preview-settings-nav" aria-label="Bagian pengaturan">
          <Link href="#portal-publik"><Globe aria-hidden="true" className="size-4" />Portal publik</Link>
          <Link href="#akses-anggota"><Users aria-hidden="true" className="size-4" />Akses anggota</Link>
          <Link href="#plant-master"><Factory aria-hidden="true" className="size-4" />Plant</Link>
          <Link href="#arsip-po"><Archive aria-hidden="true" className="size-4" />Arsip PO</Link>
        </nav>
      </section>

      <section aria-label="Ringkasan sistem workspace" className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <TonedCard tone="brand" className="gap-2.5 p-4">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
            <span>Admin</span>
            <ShieldCheck aria-hidden="true" className="size-4 text-primary" />
          </div>
          <p className="numeric text-2xl leading-none font-bold">{admins}</p>
          <p className="text-xs text-muted-foreground">Pengelola data dan akses workspace</p>
        </TonedCard>

        <TonedCard tone="berjalan" className="gap-2.5 p-4">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
            <span>Viewer Akun</span>
            <Users aria-hidden="true" className="size-4 text-running" />
          </div>
          <p className="numeric text-2xl leading-none font-bold">{viewers}</p>
          <p className="text-xs text-muted-foreground">Akses pemantauan melalui akun</p>
        </TonedCard>

        <TonedCard tone="terbayar" className="gap-2.5 p-4">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
            <span>Plant Aktif</span>
            <Factory aria-hidden="true" className="size-4 text-paid" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="numeric text-2xl leading-none font-bold">
              {activePlants}
              <span className="text-xs font-normal text-muted-foreground"> / {plants.length}</span>
            </p>
            <Badge variant="secondary" className="numeric bg-paid-surface text-paid">
              {formatShare(ratioOf(activePlants, plants.length))}
            </Badge>
          </div>
          <Meter tone="terbayar" value={ratioOf(activePlants, plants.length)} label="Rasio plant aktif" />
        </TonedCard>

        <TonedCard tone={member.workspace.public_viewer_enabled ? "invoicing" : "bap"} className="gap-2.5 p-4">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
            <span>Portal Publik</span>
            <Globe aria-hidden="true" className="size-4 text-invoicing" />
          </div>
          <p className="text-xl leading-none font-bold">{member.workspace.public_viewer_enabled ? "Aktif" : "Nonaktif"}</p>
          <p className="text-xs text-muted-foreground">{member.workspace.public_show_finance ? "Nilai keuangan ditampilkan" : "Nilai keuangan disembunyikan"}</p>
        </TonedCard>
      </section>

      <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 content-start gap-4">
          <section id="portal-publik" className="preview-settings-group" aria-labelledby="portal-heading"><h2 id="portal-heading">Portal publik</h2><PublicViewerSettingsCard
            slug={workspace}
            initial={{
              public_viewer_enabled: member.workspace.public_viewer_enabled,
              public_show_finance: member.workspace.public_show_finance,
              public_show_documents: member.workspace.public_show_documents,
            }}
            ready={member.workspace.public_settings_ready}
          />
          </section><section id="akses-anggota" className="preview-settings-group" aria-labelledby="akses-heading"><h2 id="akses-heading">Akses anggota</h2><SettingsActions slug={workspace} members={members} user={member.user.id} /></section>
        </div>

        <div className="grid min-w-0 content-start gap-4">
          <Card className="card-surface gap-0 overflow-hidden p-0">
            <CardHeader className="border-b bg-muted/30 px-5 py-3.5">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Link2 aria-hidden="true" className="size-4 text-running" />
                Tautan Internal
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 py-4">
              <ShareWorkspace slug={workspace} />
            </CardContent>
          </Card>

          <Card id="plant-master" style={{ scrollMarginTop: 88 }} className="card-surface gap-0 overflow-hidden p-0">
            <CardHeader className="border-b bg-muted/30 px-5 py-3.5">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Factory aria-hidden="true" className="size-4 text-paid" />
                Plant Master
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 py-1">
              <ul className="divide-y">
                {plants.map((plant) => (
                  <li className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm" key={plant.id}>
                    <span className="font-medium">{plant.name}</span>
                    <Badge
                      variant="secondary"
                      className={plant.active ? "bg-paid-surface text-paid" : "bg-muted text-muted-foreground"}
                    >
                      {plant.active ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card id="arsip-po" style={{ scrollMarginTop: 88 }} className="card-surface gap-0 overflow-hidden p-0">
            <CardHeader className="border-b bg-muted/30 px-5 py-3.5">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Archive aria-hidden="true" className="size-4 text-bap" />
                Arsip PO
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 py-4">
              <Button variant="outline" size="sm" className="h-9 rounded-lg" asChild>
                <Link href={path + "/projects" + urlFilters(raw, { year: "all", plant: null, archived: "1", view: null })}>
                  Buka Arsip PO
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
