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
  const path = "/w/" + workspace;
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
      <Card className="card-surface flex flex-row flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl border bg-secondary text-foreground">
            <SettingsIcon aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-xl leading-tight font-semibold tracking-tight sm:text-2xl">Pengaturan</h1>
            <Badge variant="secondary" className="mt-1 font-normal text-muted-foreground">
              {member.workspace.name}
            </Badge>
          </div>
        </div>
        <Badge
          variant="secondary"
          className={
            member.workspace.public_viewer_enabled
              ? "bg-paid-surface text-paid"
              : "bg-muted text-muted-foreground"
          }
        >
          Portal Publik: {member.workspace.public_viewer_enabled ? "Aktif" : "Nonaktif"}
        </Badge>
      </Card>

      <section aria-label="Ringkasan sistem workspace" className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <TonedCard tone="brand" className="gap-2.5 p-4">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
            <span>Admin</span>
            <ShieldCheck aria-hidden="true" className="size-4 text-primary" />
          </div>
          <p className="numeric text-2xl leading-none font-bold">{admins}</p>
          <Meter tone="brand" value={ratioOf(admins, members.length)} label="Porsi Admin" />
        </TonedCard>

        <TonedCard tone="berjalan" className="gap-2.5 p-4">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
            <span>Viewer Akun</span>
            <Users aria-hidden="true" className="size-4 text-running" />
          </div>
          <p className="numeric text-2xl leading-none font-bold">{viewers}</p>
          <Meter tone="berjalan" value={ratioOf(viewers, members.length)} label="Porsi Viewer" />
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
          <Meter
            tone={member.workspace.public_viewer_enabled ? "invoicing" : "bap"}
            value={member.workspace.public_viewer_enabled ? 100 : 0}
            label="Status portal publik"
          />
        </TonedCard>
      </section>

      <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 content-start gap-4">
          <PublicViewerSettingsCard
            slug={workspace}
            initial={{
              public_viewer_enabled: member.workspace.public_viewer_enabled,
              public_show_finance: member.workspace.public_show_finance,
              public_show_documents: member.workspace.public_show_documents,
            }}
            ready={member.workspace.public_settings_ready}
          />
          <SettingsActions slug={workspace} members={members} user={member.user.id} />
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

          <Card className="card-surface gap-0 overflow-hidden p-0">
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

          <Card className="card-surface gap-0 overflow-hidden p-0">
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
