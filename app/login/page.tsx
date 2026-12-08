import { AuthScreen } from "@/components/auth-screen";
import { safeNext, type Search } from "@/lib/domain";

export default async function Login({searchParams}: {searchParams: Promise<Search>}) {
  const input = await searchParams;
  return <AuthScreen mode="login" next={safeNext(input.next)} issue={input.error ? "Tautan sudah kedaluwarsa atau tidak valid." : undefined} />;
}
