import { V2LoginScreen } from "@/components/cobaadmin2/login-screen";
import { V2PreviewFrame } from "@/components/cobaadmin2/preview-frame";
import { safeNext, type Search } from "@/lib/domain";

export const metadata = { title: "Masuk", robots: { index: false, follow: false } };

export default async function Login({searchParams}: {searchParams: Promise<Search>}) {
  const input = await searchParams;
  const mode = input.mode === "recover" ? "recover" : "login";
  return <V2PreviewFrame><V2LoginScreen key={mode} mode={mode} next={safeNext(input.next)} loginPath="/login" progressPath="/progress" issue={input.error ? "Tautan sudah kedaluwarsa atau tidak valid." : undefined} /></V2PreviewFrame>;
}
