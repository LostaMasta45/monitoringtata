"use client";

import { WorkspaceLink as Link } from "@/components/workspace-link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, ExternalLink, Globe, Link2, TriangleAlert, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { inviteMember, updateMember, updatePublicSettings } from "@/lib/project-actions";
import { formatDate, type Role } from "@/lib/domain-display";
import { useOnline } from "@/components/workspace-sync";

export type WorkspaceMember = { user_id: string; email: string; role: Role; created_at: string };
const roleLabel = (role: Role) => (role === "admin" ? "Admin" : "Viewer");

export function PublicViewerSettingsCard({
  slug,
  initial,
  ready,
}: {
  slug: string;
  initial: {
    public_viewer_enabled: boolean;
    public_show_finance: boolean;
    public_show_documents: boolean;
  };
  ready: boolean;
}) {
  const router = useRouter();
  const online = useOnline();
  const [state, setState] = useState(initial);
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function save(next: typeof state) {
    setState(next);
    setPending(true);
    setError("");
    try {
      const res = await updatePublicSettings(slug, next);
      if (!res.ok) {
        setState(state);
        setError(res.error.message);
        toast.error(res.error.message);
        return;
      }
      toast.success("Pengaturan Portal Publik diperbarui.");
      router.refresh();
    } catch {
      setState(state);
      setError("Koneksi terputus. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function copyProgressLink() {
    try {
      await navigator.clipboard.writeText(new URL("/progress", location.origin).href);
      setCopied(true);
      toast.success("Tautan /progress disalin.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Tautan gagal disalin.");
    }
  }

  const options = [
    {
      key: "public_viewer_enabled" as const,
      title: "Portal Progres Publik (/progress)",
      desc: "Akses baca tanpa login, PO arsip disembunyikan.",
    },
    {
      key: "public_show_finance" as const,
      title: "Tampilkan Nilai Rupiah",
      desc: "Nilai PO, total portofolio, dan grafik bulanan.",
    },
    {
      key: "public_show_documents" as const,
      title: "Pratinjau File Dokumen",
      desc: "Nonaktif = hanya tampil status kelengkapan berkas.",
    },
  ];

  return (
    <Card className="card-surface gap-0 overflow-hidden p-0">
      <CardHeader className="items-center border-b bg-muted/30 px-5 py-3.5">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Globe aria-hidden="true" className="size-4 text-invoicing" />
          Portal Viewer Publik
        </CardTitle>
        <CardAction className="flex items-center gap-1.5">
          <Button type="button" variant="outline" size="sm" className="h-8 rounded-lg px-2.5 text-xs" onClick={() => void copyProgressLink()}>
            {copied ? <Check aria-hidden="true" className="size-3.5 text-paid" /> : <Copy aria-hidden="true" className="size-3.5" />}
            {copied ? "Disalin" : "Salin"}
          </Button>
          <Button variant="outline" size="sm" className="h-8 rounded-lg px-2.5 text-xs" asChild>
            <Link href="/progress" target="_blank" rel="noopener noreferrer">
              Buka <ExternalLink aria-hidden="true" className="size-3" />
            </Link>
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="grid gap-3 p-5">
        {!ready && (
          <div role="status" className="flex items-center gap-2 rounded-lg border border-bap/30 bg-bap-surface px-3 py-2 text-xs text-bap">
            <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
            <span>Migrasi publik belum diterapkan di Supabase.</span>
          </div>
        )}

        <div className="grid divide-y rounded-lg border">
          {options.map((item) => {
            const checked = state[item.key];
            const disabled = pending || !online || !ready || (item.key !== "public_viewer_enabled" && !state.public_viewer_enabled);
            return (
              <label
                key={item.key}
                className={`flex items-center justify-between gap-4 px-3.5 py-3 ${disabled ? "opacity-55" : "cursor-pointer hover:bg-muted/40"}`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{item.title}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={checked}
                  disabled={disabled}
                  onClick={() => void save({ ...state, [item.key]: !checked })}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    checked ? "bg-primary" : "bg-input"
                  }`}
                >
                  <span
                    className={`inline-block size-5 transform rounded-full bg-card shadow-xs transition-transform ${
                      checked ? "translate-x-5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </label>
            );
          })}
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-critical">
            {error}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function SettingsActions({ slug, members, user }: { slug: string; members: WorkspaceMember[]; user: string }) {
  const router = useRouter();
  const online = useOnline();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [change, setChange] = useState<{ member: WorkspaceMember; desired: Role | null }>();
  const [invitationNotice, setInvitationNotice] = useState("");

  async function manage() {
    if (!change) return;
    setPending(true);
    setError("");
    try {
      const result = await updateMember(slug, { id: change.member.user_id, desired: change.desired });
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      toast.success(change.desired ? "Peran diperbarui" : "Akses anggota dicabut");
      setChange(undefined);
      router.refresh();
    } catch {
      setError("Koneksi terputus. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Card className="card-surface gap-0 overflow-hidden p-0">
        <CardHeader className="border-b bg-muted/30 px-5 py-3.5">
          <CardTitle className="flex items-center gap-2 text-sm">
            <UserPlus aria-hidden="true" className="size-4 text-primary" />
            Undang anggota melalui email
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 p-5">
          <p className="text-xs leading-5 text-muted-foreground">Masukkan email dan pilih peran. Penerima membuka tautan undangan, membuat kata sandi sendiri, lalu masuk sesuai akses yang diberikan.</p>
          <form
            className="grid min-w-0 items-end gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(7rem,auto)_auto]"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const data = new FormData(form);
              setPending(true);
              setError("");
              setInvitationNotice("");
              try {
                const result = await inviteMember(slug, Object.fromEntries(data));
                if (!result.ok) {
                  setError(result.error.message);
                  return;
                }
                const notice = result.data.status === "added"
                  ? "Akses ditambahkan untuk " + result.data.email + ". Akun tersebut memakai kata sandi yang sudah dimiliki."
                  : "Undangan " + (result.data.status === "resent" ? "dikirim ulang" : "dikirim") + " ke " + result.data.email + ". Periksa kotak masuk atau folder spam.";
                setInvitationNotice(notice);
                toast.success(result.data.status === "added" ? "Akses anggota ditambahkan" : "Email undangan dikirim");
                form.reset();
                router.refresh();
              } catch {
                setError("Koneksi terputus. Coba lagi.");
              } finally {
                setPending(false);
              }
            }}
          >
            <label className="grid min-w-0 gap-1 text-xs font-medium text-muted-foreground">
              Email
              <Input className="h-10 rounded-lg bg-card" type="email" required maxLength={254} name="email" autoComplete="off" />
            </label>
            <label className="grid min-w-0 gap-1 text-xs font-medium text-muted-foreground">
              Peran
              <select className="field h-10" name="role">
                <option value="viewer">Viewer</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            <Button className="h-10 rounded-lg" disabled={pending || !online}>
              {pending && !change ? "Mengirim…" : "Kirim undangan"}
            </Button>
          </form>
          {invitationNotice && <p role="status" className="rounded-lg border border-paid/20 bg-paid-surface px-3 py-2.5 text-xs leading-5 text-paid">{invitationNotice}</p>}
          {error && !change && (
            <p role="alert" className="text-xs text-critical">
              {error}
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="card-surface gap-0 overflow-hidden p-0">
        <CardHeader className="items-center border-b bg-muted/30 px-5 py-3.5">
          <CardTitle className="text-sm">Anggota Workspace</CardTitle>
          <CardAction>
            <Badge variant="secondary" className="numeric">{members.length}</Badge>
          </CardAction>
        </CardHeader>
        <CardContent className="px-5 py-1">
          <ul className="divide-y">
            {members.map((m) => (
              <li key={m.user_id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div className="min-w-0">
                  <p className="break-all text-sm font-medium">
                    {m.email}
                    {m.user_id === user && " (Anda)"}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <Badge
                      variant="secondary"
                      className={m.role === "admin" ? "bg-primary-surface text-primary" : "bg-running-surface text-running"}
                    >
                      {roleLabel(m.role)}
                    </Badge>
                    <span className="numeric text-xs text-muted-foreground">{formatDate(m.created_at)}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-lg text-xs"
                    disabled={pending || !online}
                    onClick={() => {
                      setError("");
                      setChange({ member: m, desired: m.role === "admin" ? "viewer" : "admin" });
                    }}
                  >
                    Ubah ke {m.role === "admin" ? "Viewer" : "Admin"}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 rounded-lg text-xs text-critical"
                    disabled={pending || !online}
                    onClick={() => {
                      setError("");
                      setChange({ member: m, desired: null });
                    }}
                  >
                    Cabut
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(change)}
        onOpenChange={(open) => {
          if (!open && !pending) setChange(undefined);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{change?.desired ? "Ubah peran anggota" : "Cabut akses anggota"}</DialogTitle>
            <DialogDescription>
              {change?.member.email}
              {change?.desired ? " akan menjadi " + roleLabel(change.desired) + "." : " tidak lagi dapat membuka workspace ini."}
            </DialogDescription>
          </DialogHeader>
          {error && change && (
            <p role="alert" className="text-xs text-critical">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setChange(undefined)} disabled={pending}>
              Batalkan
            </Button>
            <Button disabled={pending || !online} onClick={() => void manage()}>
              {pending ? "Memproses…" : "Konfirmasi"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function ShareWorkspace({ slug }: { slug: string }) {
  return (
    <Button
      variant="outline"
      size="sm"
      className="h-9 rounded-lg"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(new URL("/w/" + slug, location.origin).href);
          toast.success("Tautan workspace disalin.");
        } catch {
          toast.error("Tautan gagal disalin.");
        }
      }}
    >
      <Link2 aria-hidden="true" className="size-4" />
      Salin tautan admin
    </Button>
  );
}
