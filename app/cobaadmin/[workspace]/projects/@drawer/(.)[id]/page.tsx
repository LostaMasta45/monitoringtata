import Detail from "@/app/cobaadmin/[workspace]/projects/[id]/page";
import { ProjectDetailDrawer } from "@/components/project-detail-drawer";
import type { Search } from "@/lib/domain";

export default function Drawer(props:{params:Promise<{workspace:string;id:string}>;searchParams:Promise<Search>}) {
  return <ProjectDetailDrawer><Detail {...props}/></ProjectDetailDrawer>;
}
