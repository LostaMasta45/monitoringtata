export default function Loading() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-60 rounded-full bg-slate-200/80 dark:bg-slate-800" />
          <div className="h-4 w-80 rounded-full bg-slate-200/60 dark:bg-slate-800/70" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-36 rounded-full bg-white/80 dark:bg-slate-800" />
          <div className="h-9 w-28 rounded-full bg-white/80 dark:bg-slate-800" />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="v2-card h-[310px] p-5" />
        <div className="v2-card h-[310px] p-5" />
        <div className="v2-card h-[310px] p-5" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.1fr)]">
        <div className="v2-card h-[360px] p-5" />
        <div className="v2-card h-[360px] p-5" />
      </div>
    </div>
  );
}
