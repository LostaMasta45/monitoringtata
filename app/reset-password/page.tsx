import { AuthScreen } from "@/components/auth-screen";
import { identity } from "@/lib/access";
import type { Search } from "@/lib/domain";

export default async function Reset({searchParams}: {searchParams: Promise<Search>}) {
  const input = await searchParams;
  const signedIn = input.mode === "update" && await identity().then(() => true, () => false);
  return <AuthScreen mode={signedIn ? "update" : "recover"} />;
}
