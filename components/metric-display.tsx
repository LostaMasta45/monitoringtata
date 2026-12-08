import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { Stage } from "@/lib/domain";
import { cn } from "@/lib/utils";

export type Tone = Stage | "brand" | "critical";

export function TonedCard({ tone, className, ...props }: React.ComponentProps<typeof Card> & { tone: Tone }) {
  return <Card data-tone={tone} className={cn("card-surface tone-card min-w-0", className)} {...props} />;
}

export function Meter({ value, label, tone, className }: { value: number; label: string; tone: Tone; className?: string }) {
  return <Progress data-tone={tone} className={cn("tone-track h-1.5", className)} value={value} aria-label={label} />;
}

export function ratioOf(value: string | number, total: string | number) {
  const denominator = BigInt(total);
  if (!denominator) return 0;
  return Number((1000n * BigInt(value) + denominator / 2n) / denominator) / 10;
}

const percentage = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export function formatShare(ratio: number) {
  return percentage.format(ratio) + "%";
}
