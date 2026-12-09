"use client";

import { useEffect } from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";

export default function CobaAdmin3ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("cobaadmin3 error:", error);
  }, [error]);

  return (
    <div className="px-4 py-12 lg:px-0">
      <div className="v2-card mx-auto max-w-md p-7 text-center">
        <div
          className="mx-auto grid size-12 place-items-center rounded-full"
          style={{ backgroundColor: "var(--v2-danger-bg)", color: "var(--v2-danger-txt)" }}
        >
          <TriangleAlert className="size-5" />
        </div>
        <h2 className="mt-4 text-base font-semibold" style={{ color: "var(--v2-ink)" }}>
          Terjadi kendala memuat halaman
        </h2>
        <p className="mt-1.5 text-xs" style={{ color: "var(--v2-ink3)" }}>
          {error.message || "Data workspace belum dapat dimuat saat ini."}
        </p>
        <button
          type="button"
          onClick={reset}
          className="v2-dark-btn mt-5 inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-semibold"
        >
          <RotateCcw className="size-3.5" />
          Muat Ulang
        </button>
      </div>
    </div>
  );
}
