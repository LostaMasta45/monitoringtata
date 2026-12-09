import { AccessError, member } from "@/lib/access";

export async function GET(_request:Request,{params}: {params:Promise<{workspace:string}>}) {
  const {workspace}=await params;
  const headers={"Cache-Control":"private, no-store"};
  try {
    const m=await member(workspace);
    return Response.json({role:m.role,revision:m.workspace.revision},{headers});
  } catch (error) {
    const status=error instanceof AccessError && error.code==="UNAUTHENTICATED" ? 401 : error instanceof AccessError && error.code==="FORBIDDEN" ? 403 : 503;
    return Response.json({ok:false},{status,headers});
  }
}
