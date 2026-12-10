import { WorkspaceLink as Link } from "@/components/workspace-link";
import { Archive, ArrowUpRight, Factory, Globe, Link2, ShieldCheck, Users } from "lucide-react";
import { z } from "zod";
import { pageMember } from "@/lib/access";
import { readFilters, role, urlFilters, uuid, type Search } from "@/lib/domain";
import { getDashboard, getPlants, getProfile } from "@/lib/project-queries";
import { SettingsActions, ShareWorkspace } from "@/components/settings-actions";
import { V2ThemeSettingsCard } from "@/components/cobaadmin2/theme-settings-card";
import { V3SettingsMembersMobile } from "@/components/cobaadmin3/settings-members-mobile";
import { fullRupiah, initialsOf, plantTag } from "@/components/cobaadmin2/format";

export const metadata = { title: "Pengaturan Workspace" };

const PLANT_BADGE_STYLES = [
  { bg: "var(--v2-accent-soft)", ink: "var(--v2-accent-soft-txt)" },
  { bg: "var(--v2-warn-bg)", ink: "var(--v2-warn-txt)" },
  { bg: "rgba(37, 99, 235, 0.12)", ink: "#2563EB" },
  { bg: "rgba(124, 58, 237, 0.12)", ink: "#7C3AED" },
];

export default async function CobaAdmin3Settings({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ workspace }, raw] = await Promise.all([params, searchParams]);
  const base = `/w/${workspace}`;
  const member = await pageMember(workspace, `${base}/settings`, true);

  const [result, plants, profile, dashboard] = await Promise.all([
    member.db.rpc("list_members", { target: member.workspace.id }),
    getPlants(member),
    getProfile(member),
    getDashboard(member, readFilters({ year: "all" })),
  ]);

  if (result.error) throw new Error("Daftar anggota tidak dapat dimuat.");
  const members = z
    .array(z.object({ user_id: uuid, email: z.string(), role, created_at: z.string() }))
    .parse(result.data);

  const admins = members.filter((item) => item.role === "admin").length;
  const viewers = members.length - admins;
  const activePlants = plants.filter((p) => p.active).length;

  const displayName =
    profile?.display_name?.trim() ||
    (member.user.email ? member.user.email.split("@")[0] : "Admin Workspace");
  const email = member.user.email ?? "";
  const initials = initialsOf(displayName);

  const plantStatsById = new Map(dashboard.plants.map((pl) => [pl.id, pl]));
  const plantStatsByName = new Map(dashboard.plants.map((pl) => [pl.name.toLowerCase(), pl]));

  return (
    <div className="lg:space-y-5">
      {/* MOBILE CURVED CANOPY SETTINGS HEADER (< lg) — connects seamlessly to overlapping profile card below */}
      <section className="v3-curved-header px-4 pt-1 pb-11 sm:px-5 lg:hidden">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1
              className="truncate text-[20px] leading-tight font-bold tracking-[-0.025em]"
              style={{ color: "var(--v3-header-ink)" }}
            >
              Pengaturan Workspace
            </h1>
            <p className="mt-0.5 truncate text-[12px]" style={{ color: "var(--v3-header-muted)" }}>
              {member.workspace.name} ({workspace})
            </p>
          </div>
          <Link
            href={`${base}/portal`}
            className="v3-header-chip inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[11px] font-semibold"
          >
            Portal
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </section>

      {/* BODY WRAPPER */}
      <div className="space-y-4 px-4 sm:px-5 lg:space-y-5 lg:px-0">
        {/* MOBILE CONNECTED OVERLAPPING PROFILE CARD (< lg) */}
        <section className="v3-hero-surface relative z-10 -mt-7 p-4 lg:hidden">
          <div className="flex items-center gap-3.5">
            <span className="v2-teal-grad grid size-12 shrink-0 place-items-center rounded-full text-sm font-bold text-white shadow-sm">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p
                  className="truncate text-[16px] leading-tight font-bold"
                  style={{ color: "var(--v3-hero-ink)" }}
                >
                  {displayName}
                </p>
                <span
                  className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                  style={{ backgroundColor: "var(--v2-accent-soft)", color: "var(--v2-accent-soft-txt)" }}
                >
                  <ShieldCheck className="size-3" />
                  Admin
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs" style={{ color: "var(--v3-hero-muted)" }}>
                {email}
              </p>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-3 gap-2">
            <div className="v3-hero-inner p-2.5 text-center">
              <p className="text-[10.5px]" style={{ color: "var(--v2-ink3)" }}>
                Admin
              </p>
              <p className="v2-num mt-0.5 text-[18px] font-bold" style={{ color: "var(--v2-ink)" }}>
                {admins}
              </p>
            </div>
            <div className="v3-hero-inner p-2.5 text-center">
              <p className="text-[10.5px]" style={{ color: "var(--v2-ink3)" }}>
                Viewer
              </p>
              <p className="v2-num mt-0.5 text-[18px] font-bold" style={{ color: "var(--v2-ink)" }}>
                {viewers}
              </p>
            </div>
            <div className="v3-hero-inner p-2.5 text-center">
              <p className="text-[10.5px]" style={{ color: "var(--v2-ink3)" }}>
                Plant Aktif
              </p>
              <p
                className="v2-num mt-0.5 text-[18px] font-bold"
                style={{ color: "var(--v2-accent-soft-txt)" }}
              >
                {activePlants}/{plants.length}
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link
              href={`${base}/portal`}
              className="v2-pill inline-flex h-9 items-center justify-center gap-1.5 px-3 text-[11.5px] font-semibold"
              style={{ color: "var(--v2-ink)" }}
            >
              <Globe className="size-3.5" style={{ color: "var(--v2-accent)" }} />
              Portal: {member.workspace.public_viewer_enabled ? "Aktif" : "Mati"}
            </Link>
            <Link
              href={`${base}/projects${urlFilters(raw, { year: "all", plant: null, archived: "1", view: null })}`}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold"
              style={{ backgroundColor: "var(--v2-warn-bg)", color: "var(--v2-warn-txt)" }}
            >
              <Archive className="size-3.5" />
              Buka Arsip PO →
            </Link>
          </div>
        </section>

        {/* DESKTOP HEADER ROW (>= lg — 100% untouched) */}
        <div className="hidden flex-wrap items-end justify-between gap-4 lg:flex">
          <div className="min-w-0">
            <h1
              className="text-[25px] leading-tight font-semibold tracking-[-0.03em] sm:text-[28px]"
              style={{ color: "var(--v2-ink)" }}
            >
              Pengaturan Workspace
            </h1>
            <p className="mt-1 text-[13px] leading-relaxed" style={{ color: "var(--v2-ink3)" }}>
              {member.workspace.name} · Kelola profil admin, tema tampilan, master plant, dan akses tim.
            </p>
          </div>

          <Link
            href={`${base}/portal`}
            className="v2-pill inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap px-4 text-xs font-semibold transition-opacity hover:opacity-85"
            style={{
              color: member.workspace.public_viewer_enabled
                ? "var(--v2-accent-soft-txt)"
                : "var(--v2-ink2)",
            }}
          >
            <Globe className="size-3.5" />
            Portal Publik: {member.workspace.public_viewer_enabled ? "Aktif" : "Nonaktif"}
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>

        {/* Shared 12-Column Grid (5 + 7) */}
        <div className="grid min-w-0 gap-5 xl:grid-cols-12">
          {/* Left Column: Profile (Desktop) + Theme Switcher + Tautan & Arsip */}
          <div className="flex min-w-0 flex-col gap-5 xl:col-span-5">
            <section className="v2-card hidden p-5 sm:p-6 lg:block">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-semibold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
                  Profil &amp; Akun Admin
                </h2>
                <span
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold"
                  style={{
                    backgroundColor: "var(--v2-accent-soft)",
                    color: "var(--v2-accent-soft-txt)",
                  }}
                >
                  <ShieldCheck className="size-3" />
                  Admin
                </span>
              </div>

              <div className="v2-tile mt-4 flex items-center gap-3.5 p-4">
                <span
                  className="grid size-12 shrink-0 place-items-center rounded-full text-sm font-bold text-white"
                  style={{ backgroundColor: "var(--v2-accent)" }}
                >
                  {initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                    {displayName}
                  </p>
                  <p className="truncate text-xs" style={{ color: "var(--v2-ink3)" }}>
                    {email}
                  </p>
                  <p className="mt-1 text-[11px] font-medium" style={{ color: "var(--v2-ink3)" }}>
                    Workspace · <span style={{ color: "var(--v2-ink2)" }}>{member.workspace.name}</span> ({workspace})
                  </p>
                </div>
              </div>

              <div className="mt-3.5 grid grid-cols-3 gap-2.5">
                <div className="v2-tile p-3">
                  <span className="flex items-center gap-1 text-[11px]" style={{ color: "var(--v2-ink3)" }}>
                    <ShieldCheck className="size-3" />
                    Admin
                  </span>
                  <p className="v2-num mt-1.5 text-[20px] leading-none font-bold" style={{ color: "var(--v2-ink)" }}>
                    {admins}
                  </p>
                </div>
                <div className="v2-tile p-3">
                  <span className="flex items-center gap-1 text-[11px]" style={{ color: "var(--v2-ink3)" }}>
                    <Users className="size-3" />
                    Viewer
                  </span>
                  <p className="v2-num mt-1.5 text-[20px] leading-none font-bold" style={{ color: "var(--v2-ink)" }}>
                    {viewers}
                  </p>
                </div>
                <div className="v2-tile p-3">
                  <span className="flex items-center gap-1 text-[11px]" style={{ color: "var(--v2-ink3)" }}>
                    <Factory className="size-3" />
                    Plant
                  </span>
                  <p className="v2-num mt-1.5 text-[20px] leading-none font-bold" style={{ color: "var(--v2-ink)" }}>
                    {activePlants}
                    <span className="text-xs font-normal" style={{ color: "var(--v2-ink3)" }}>
                      /{plants.length}
                    </span>
                  </p>
                </div>
              </div>
            </section>

            {/* Tampilan & Tema Warna */}
            <V2ThemeSettingsCard />

            {/* Tautan Internal & Arsip PO */}
            <section className="v2-card space-y-4 p-5 sm:p-6">
              <div>
                <h2 className="flex items-center gap-2 text-[16px] font-semibold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
                  <Link2 className="size-4" style={{ color: "var(--v2-accent)" }} />
                  Tautan Internal &amp; Arsip PO
                </h2>
                <p className="mt-0.5 text-xs" style={{ color: "var(--v2-ink3)" }}>
                  Bagikan tautan workspace untuk anggota akun atau buka arsip PO yang telah dihapus.
                </p>
              </div>

              <div className="v2-tile p-4">
                <ShareWorkspace slug={workspace} />
              </div>

              <div className="v2-tile flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex items-center gap-2.5">
                  <Archive className="size-4" style={{ color: "var(--v2-warn)" }} />
                  <div>
                    <p className="text-[13px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                      Arsip Purchase Order
                    </p>
                    <p className="text-[11.5px]" style={{ color: "var(--v2-ink3)" }}>
                      Lihat atau pulihkan PO yang dipindahkan ke arsip.
                    </p>
                  </div>
                </div>
                <Link
                  href={`${base}/projects${urlFilters(raw, { year: "all", plant: null, archived: "1", view: null })}`}
                  className="v2-dark-btn inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-xs font-semibold"
                >
                  Buka Arsip PO →
                </Link>
              </div>
            </section>
          </div>

          {/* Right Column: Master Plant + Akses Anggota */}
          <div className="flex min-w-0 flex-col gap-5 xl:col-span-7">
            <section className="v2-card p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[16px] font-semibold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
                    Master Plant &amp; Beban PO
                  </h2>
                  <p className="mt-0.5 text-xs" style={{ color: "var(--v2-ink3)" }}>
                    Daftar seluruh lokasi plant beserta beban PO aktif dan nilai kontrak berjalan.
                  </p>
                </div>
                <span
                  className="v2-num shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold"
                  style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink2)" }}
                >
                  {activePlants} Aktif
                </span>
              </div>

              {/* Mobile Plant Cards (FigCraft Card_Plants10 with colored Plant Code badges) */}
              <div className="space-y-2 sm:hidden">
                {plants.map((plant, idx) => {
                  const stat =
                    plantStatsById.get(plant.id) ?? plantStatsByName.get(plant.name.toLowerCase());
                  const badgeStyle = PLANT_BADGE_STYLES[idx % PLANT_BADGE_STYLES.length];
                  return (
                    <div key={plant.id} className="v2-tile flex items-center justify-between gap-3 p-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="grid h-7 min-w-8 shrink-0 place-items-center rounded-lg px-1.5 text-[10.5px] font-bold"
                          style={{ backgroundColor: badgeStyle.bg, color: badgeStyle.ink }}
                        >
                          {plantTag(plant.name, idx)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                            {plant.name}
                          </p>
                          <p className="v2-money v2-num mt-0.5 text-[11.5px] font-semibold" style={{ color: "var(--v2-ink2)" }}>
                            {stat?.count ?? 0} PO · {stat ? fullRupiah(stat.value) : "Rp 0"}
                          </p>
                        </div>
                      </div>
                      <span
                        className="shrink-0 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
                        style={
                          plant.active
                            ? { backgroundColor: "var(--v2-success-bg)", color: "var(--v2-success-txt)" }
                            : { backgroundColor: "var(--v2-surface)", color: "var(--v2-ink3)" }
                        }
                      >
                        {plant.active ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Plant Table (>= sm — 100% untouched) */}
              <div className="hidden sm:block">
                <div
                  className="grid grid-cols-[minmax(0,1.4fr)_88px_124px_84px] items-center gap-4 rounded-[12px] px-3.5 py-2.5 text-[11.5px] font-medium whitespace-nowrap"
                  style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink3)" }}
                >
                  <span>Nama Plant</span>
                  <span className="text-right">PO Aktif</span>
                  <span className="text-right">Nilai Kontrak</span>
                  <span className="text-right">Status</span>
                </div>

                <div className="mt-1.5 divide-y" style={{ borderColor: "var(--v2-divider)" }}>
                  {plants.map((plant) => {
                    const stat =
                      plantStatsById.get(plant.id) ?? plantStatsByName.get(plant.name.toLowerCase());
                    return (
                      <div
                        key={plant.id}
                        className="grid grid-cols-[minmax(0,1.4fr)_88px_124px_84px] items-center gap-4 px-3.5 py-3 text-sm"
                      >
                        <span className="truncate text-[13px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                          {plant.name}
                        </span>
                        <span className="v2-num text-right text-xs font-medium whitespace-nowrap" style={{ color: "var(--v2-ink2)" }}>
                          {stat?.count ?? 0} PO
                        </span>
                        <span className="v2-money v2-num text-right text-xs font-semibold" style={{ color: "var(--v2-ink)" }}>
                          {stat ? fullRupiah(stat.value) : "Rp 0"}
                        </span>
                        <div className="flex justify-end">
                          <span
                            className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                            style={
                              plant.active
                                ? { backgroundColor: "var(--v2-success-bg)", color: "var(--v2-success-txt)" }
                                : { backgroundColor: "var(--v2-tile)", color: "var(--v2-ink3)" }
                            }
                          >
                            {plant.active ? "Aktif" : "Nonaktif"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Akses Anggota & Keamanan */}
            <section className="v2-card p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[16px] font-semibold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
                    Akses Anggota &amp; Keamanan
                  </h2>
                  <p className="mt-0.5 text-xs" style={{ color: "var(--v2-ink3)" }}>
                    Undang anggota baru, kelola peran Admin atau Viewer, dan atur akses workspace.
                  </p>
                </div>
                <span
                  className="v2-num shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold lg:hidden"
                  style={{ backgroundColor: "var(--v2-accent-soft)", color: "var(--v2-accent-soft-txt)" }}
                >
                  {members.length} Anggota
                </span>
              </div>

              {/* Mobile FigCraft 10 Compact Members & Invite (< lg) */}
              <V3SettingsMembersMobile slug={workspace} members={members} user={member.user.id} />

              {/* Desktop SettingsActions (>= lg — 100% untouched) */}
              <div className="hidden lg:block">
                <SettingsActions slug={workspace} members={members} user={member.user.id} />
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
