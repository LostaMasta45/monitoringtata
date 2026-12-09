import { AuthScreen } from "@/components/auth-screen";
import { identity } from "@/lib/access";
import { safeNext, type Search } from "@/lib/domain";

export default async function Reset({searchParams}: {searchParams: Promise<Search>}) {
  const input = await searchParams;
  const session = input.mode === "update" ? await identity().catch(() => null) : null;
  const expired = Boolean(input.error) || (input.mode === "update" && !session);
  return <AuthScreen mode={session ? "update" : "recover"} email={session?.user.email} invite={input.flow === "invite"} next={safeNext(input.next)} issue={expired ? (input.flow === "invite" ? "Tautan undangan sudah kedaluwarsa atau pernah digunakan. Minta Admin mengirim ulang undangan, atau gunakan pemulihan email di bawah." : "Tautan pemulihan sudah kedaluwarsa atau pernah digunakan. Minta tautan baru melalui email.") : undefined} />;
}
