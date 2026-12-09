import { V3AuthScreen } from "@/components/cobaadmin3/auth-screen";
import { safeNext, type Search } from "@/lib/domain";

export const metadata = {
  title: "Masuk · AJM V3",
  robots: { index: false, follow: false },
};

export default async function CobaAdmin3LoginPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const input = await searchParams;
  const mode = input.mode === "recover" ? "recover" : "login";

  return (
    <V3AuthScreen
      key={mode}
      mode={mode}
      next={safeNext(input.next || "/cobaadmin3/ajm/overview", "/cobaadmin3/ajm/overview")}
      loginPath="/cobaadmin3/login"
      progressPath="/cobaadmin3/progress"
      issue={input.error ? "Tautan sudah tidak berlaku. Silakan masuk kembali." : undefined}
    />
  );
}
