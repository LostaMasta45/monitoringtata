import type { Result } from "@/lib/domain";
export const privateHeaders={"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"};
const status:Record<string,number>={UNAUTHENTICATED:401,FORBIDDEN:403,NOT_FOUND:404,CONFLICT:409,DUPLICATE:409,VALIDATION:422,INVALID_FILE:422,TOO_LARGE:413,REPORT_TOO_LARGE:413,RATE_LIMIT:429,EMPTY:422,UNAVAILABLE:503};
export function reply<T>(result:Result<T>) {
  return Response.json(result,{status:result.ok?200:status[result.error.code]??500,headers:privateHeaders});
}
