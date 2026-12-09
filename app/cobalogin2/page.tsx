import { V2PreviewFrame } from "@/components/cobaadmin2/preview-frame";
import { V2LoginScreen } from "@/components/cobaadmin2/login-screen";
import { safeNext, type Search } from "@/lib/domain";

export const metadata = { title: "Masuk · AJM Preview", robots: { index: false, follow: false } };

export default async function LoginPreview({ searchParams }: { searchParams: Promise<Search> }) {
  const input = await searchParams;
  return <V2PreviewFrame><V2LoginScreen key={input.mode === "recover" ? "recover" : "login"} mode={input.mode === "recover" ? "recover" : "login"} next={safeNext(input.next || "/cobaadmin2/ajm/overview")} issue={input.error ? "Tautan sudah tidak berlaku. Silakan masuk kembali." : undefined} /></V2PreviewFrame>;
}
