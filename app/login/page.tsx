import { ProductionAuthResponsive } from "@/components/cobaadmin3/production-auth-responsive";
import { V2PreviewFrame } from "@/components/cobaadmin2/preview-frame";
import { safeNext, type Search } from "@/lib/domain";
import "@/app/cobaadmin3/v3-calm-teal-curved.css";

export const metadata = { title: "Masuk", robots: { index: false, follow: false } };

export default async function Login({ searchParams }: { searchParams: Promise<Search> }) {
  const input = await searchParams;
  const mode = input.mode === "recover" ? "recover" : "login";
  return (
    <V2PreviewFrame>
      <ProductionAuthResponsive
        key={mode}
        mode={mode}
        next={safeNext(input.next)}
        loginPath="/login"
        progressPath="/progress"
        issue={input.error ? "Tautan sudah kedaluwarsa atau tidak valid." : undefined}
      />
    </V2PreviewFrame>
  );
}
