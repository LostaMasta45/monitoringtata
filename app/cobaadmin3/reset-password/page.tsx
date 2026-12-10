import { V3AuthScreen } from "@/components/cobaadmin3/auth-screen";
import { identity } from "@/lib/access";
import { safeNext, type Search } from "@/lib/domain";

export const metadata = {
  title: "Aktivasi & Pemulihan Akun",
  description: "Aktivasi akun undangan admin atau atur ulang kata sandi ruang kerja AJM Monitoring.",
  robots: { index: true, follow: true },
};

export default async function CobaAdmin3ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const input = await searchParams;
  const previewInvite = input.preview === "invite";
  const session =
    input.mode === "update" || previewInvite
      ? await identity().catch(() => null)
      : null;

  const isUpdateMode = Boolean(session) || previewInvite;
  const isInvite = input.flow === "invite" || previewInvite;
  const expired =
    !previewInvite && (Boolean(input.error) || (input.mode === "update" && !session));

  return (
    <V3AuthScreen
      key={isUpdateMode ? "update" : "recover"}
      mode={isUpdateMode ? "update" : "recover"}
      email={session?.user.email ?? (previewInvite ? "undangan.admin@ajm-group.id" : undefined)}
      invite={isInvite}
      previewOnly={previewInvite && !session}
      next={safeNext(input.next || "/cobaadmin3/ajm/overview", "/cobaadmin3/ajm/overview")}
      loginPath="/cobaadmin3/login"
      progressPath="/cobaadmin3/progress"
      issue={
        expired
          ? input.flow === "invite"
            ? "Tautan undangan sudah kedaluwarsa atau pernah digunakan. Minta Admin mengirim ulang undangan, atau gunakan pemulihan email di bawah."
            : "Tautan pemulihan sudah kedaluwarsa atau pernah digunakan. Minta tautan baru melalui email."
          : undefined
      }
    />
  );
}
