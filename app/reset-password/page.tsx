import { ProductionAuthResponsive } from "@/components/cobaadmin3/production-auth-responsive";
import { V2PreviewFrame } from "@/components/cobaadmin2/preview-frame";
import { identity } from "@/lib/access";
import { safeNext, type Search } from "@/lib/domain";
import "@/app/cobaadmin3/v3-calm-teal-curved.css";

export const metadata = { title: "Pemulihan akun", robots: { index: false, follow: false } };

export default async function Reset({ searchParams }: { searchParams: Promise<Search> }) {
  const input = await searchParams;
  const session = input.mode === "update" ? await identity().catch(() => null) : null;
  const expired = Boolean(input.error) || (input.mode === "update" && !session);
  return (
    <V2PreviewFrame>
      <ProductionAuthResponsive
        mode={session ? "update" : "recover"}
        email={session?.user.email}
        invite={input.flow === "invite"}
        next={safeNext(input.next)}
        loginPath="/login"
        progressPath="/progress"
        issue={
          expired
            ? input.flow === "invite"
              ? "Tautan undangan sudah kedaluwarsa atau pernah digunakan. Minta Admin mengirim ulang undangan, atau gunakan pemulihan email di bawah."
              : "Tautan pemulihan sudah kedaluwarsa atau pernah digunakan. Minta tautan baru melalui email."
            : undefined
        }
      />
    </V2PreviewFrame>
  );
}
