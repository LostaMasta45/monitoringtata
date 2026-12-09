import ProgressRoomPage from "@/components/cobaadmin2/progress-room-page";
import type { Search } from "@/lib/domain";

export const metadata = { title: "Portal Progres Proyek", description: "Pantau perkembangan pekerjaan, target, dan PO AJM." };

export default function PublicProgressPage({ searchParams }: { searchParams: Promise<Search> }) {
  return <ProgressRoomPage searchParams={searchParams} basePath="/progress" loginPath="/login" />;
}
