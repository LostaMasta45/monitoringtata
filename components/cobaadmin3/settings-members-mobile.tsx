"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { inviteMember, updateMember } from "@/lib/project-actions";
import { formatDate, type Role } from "@/lib/domain-display";
import { useOnline } from "@/components/workspace-sync";
import type { WorkspaceMember } from "@/components/settings-actions";

const roleLabel = (role: Role) => (role === "admin" ? "Admin" : "Viewer");

export function V3SettingsMembersMobile({
  slug,
  members,
  user,
}: {
  slug: string;
  members: WorkspaceMember[];
  user: string;
}) {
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
    <div className="space-y-3.5 lg:hidden">
      {/* Compact Inline Invite Form (FigCraft InvEm10 + InvRl10 + InvBtn10) */}
      <form
        className="space-y-2.5"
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
            const notice =
              result.data.status === "added"
                ? "Akses ditambahkan untuk " + result.data.email + "."
                : "Undangan " +
                  (result.data.status === "resent" ? "dikirim ulang" : "dikirim") +
                  " ke " +
                  result.data.email +
                  ".";
            setInvitationNotice(notice);
            toast.success(
              result.data.status === "added" ? "Akses anggota ditambahkan" : "Email undangan dikirim",
            );
            form.reset();
            router.refresh();
          } catch {
            setError("Koneksi terputus. Coba lagi.");
          } finally {
            setPending(false);
          }
        }}
      >
        <input
          type="email"
          name="email"
          required
          maxLength={254}
          autoComplete="off"
          aria-label="Email anggota baru"
          placeholder="Undang email anggota..."
          className="v3-mobile-field h-10 w-full px-3.5 text-[13px]"
        />
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <select
            name="role"
            aria-label="Peran anggota"
            className="v3-mobile-field h-10 px-3 text-[12.5px] font-semibold"
          >
            <option value="viewer">Peran: Viewer</option>
            <option value="admin">Peran: Admin</option>
          </select>
          <button
            type="submit"
            disabled={pending || !online}
            className="v2-teal-grad inline-flex h-10 shrink-0 items-center justify-center rounded-full px-5 text-xs font-bold text-white shadow-xs transition-opacity active:opacity-85 disabled:opacity-50"
          >
            {pending && !change ? "Mengirim…" : "Kirim"}
          </button>
        </div>
      </form>

      {invitationNotice && (
        <p
          role="status"
          className="rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed font-medium"
          style={{ backgroundColor: "var(--v2-success-bg)", color: "var(--v2-success-txt)" }}
        >
          {invitationNotice}
        </p>
      )}
      {error && !change && (
        <p
          role="alert"
          className="rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed font-medium"
          style={{ backgroundColor: "var(--v2-danger-bg)", color: "var(--v2-danger-txt)" }}
        >
          {error}
        </p>
      )}

      {/* Compact Divided Member Rows (FigCraft M1/M2) */}
      <ul className="divide-y" style={{ borderColor: "var(--v2-divider)" }}>
        {members.map((m) => (
          <li key={m.user_id} className="space-y-2 py-3 first:pt-1 last:pb-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                  {m.email}
                  {m.user_id === user && " (Anda)"}
                </p>
                <p className="v2-num mt-0.5 text-[11px]" style={{ color: "var(--v2-ink3)" }}>
                  {roleLabel(m.role)} · Bergabung {formatDate(m.created_at)}
                </p>
              </div>
              <span
                className="shrink-0 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
                style={
                  m.role === "admin"
                    ? { backgroundColor: "var(--v2-accent-soft)", color: "var(--v2-accent-soft-txt)" }
                    : { backgroundColor: "var(--v2-tile)", color: "var(--v2-ink2)" }
                }
              >
                {roleLabel(m.role)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pending || !online}
                onClick={() => {
                  setError("");
                  setChange({ member: m, desired: m.role === "admin" ? "viewer" : "admin" });
                }}
                className="inline-flex h-7 items-center rounded-full px-3 text-[11px] font-semibold transition-opacity active:opacity-80 disabled:opacity-50"
                style={
                  m.role === "admin"
                    ? { backgroundColor: "var(--v2-tile)", color: "var(--v2-ink2)" }
                    : { backgroundColor: "var(--v2-accent-soft)", color: "var(--v2-accent-soft-txt)" }
                }
              >
                Ubah ke {m.role === "admin" ? "Viewer" : "Admin"}
              </button>
              <button
                type="button"
                disabled={pending || !online}
                onClick={() => {
                  setError("");
                  setChange({ member: m, desired: null });
                }}
                className="inline-flex h-7 items-center rounded-full px-3 text-[11px] font-semibold transition-opacity active:opacity-80 disabled:opacity-50"
                style={{ backgroundColor: "var(--v2-danger-bg)", color: "var(--v2-danger-txt)" }}
              >
                Cabut
              </button>
            </div>
          </li>
        ))}
      </ul>

      {/* Role / Revoke Confirmation Dialog */}
      <Dialog
        open={Boolean(change)}
        onOpenChange={(open) => {
          if (!open && !pending) setChange(undefined);
        }}
      >
        {change && (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {change.desired ? "Ubah peran ke " + roleLabel(change.desired) : "Cabut akses anggota"}
              </DialogTitle>
              <DialogDescription>
                {change.member.email}.{" "}
                {change.desired
                  ? "Perubahan berlaku segera pada sesi berikutnya."
                  : "Anggota tidak dapat lagi membuka workspace ini."}
              </DialogDescription>
            </DialogHeader>
            {error && (
              <p role="alert" className="text-xs text-critical">
                {error}
              </p>
            )}
            <DialogFooter>
              <Button variant="outline" disabled={pending} onClick={() => setChange(undefined)}>
                Batalkan
              </Button>
              <Button disabled={pending || !online} onClick={() => void manage()}>
                {pending ? "Menyimpan…" : "Konfirmasi"}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
