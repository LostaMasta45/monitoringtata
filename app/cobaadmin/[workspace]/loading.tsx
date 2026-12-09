import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return <div role="status" aria-label="Memuat workspace" className="grid gap-6 p-4 md:p-6">
    <Skeleton className="h-8 w-52"/>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({length:4},(_,i)=><Skeleton key={i} className="h-28"/>)}
    </div>
    <Skeleton className="h-72"/>
  </div>;
}
