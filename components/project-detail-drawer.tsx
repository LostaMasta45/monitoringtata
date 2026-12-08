"use client";

import { useRouter } from "next/navigation";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

export function ProjectDetailDrawer({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const isMobile = useIsMobile();

  return (
    <Sheet open onOpenChange={(open) => { if (!open) router.back(); }}>
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        className={cn(
          "gap-0 overflow-y-auto",
          isMobile ? "max-h-[90dvh] rounded-t-2xl pb-[max(1.5rem,env(safe-area-inset-bottom,0px))]" : "w-full sm:max-w-3xl",
        )}
      >
        {isMobile && (
          <div className="sticky top-0 z-10 flex justify-center bg-card pt-3 pb-1" aria-hidden="true">
            <span className="h-1.5 w-10 rounded-full bg-border" />
          </div>
        )}
        <SheetHeader className="sr-only">
          <SheetTitle>Detail PO</SheetTitle>
          <SheetDescription>Ringkasan, dokumen, dan aktivitas PO.</SheetDescription>
        </SheetHeader>
        <div className={cn("grid gap-5 px-4 pb-6 sm:px-6", isMobile ? "pt-3" : "pt-12")}>{children}</div>
      </SheetContent>
    </Sheet>
  );
}
