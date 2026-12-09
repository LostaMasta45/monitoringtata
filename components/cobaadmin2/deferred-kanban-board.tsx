"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import type { V2KanbanBoard } from "./kanban-board";

const LazyKanbanBoard = dynamic(
  () => import("./kanban-board").then((m) => m.V2KanbanBoard),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        className="v2-card grid min-h-[360px] place-items-center text-xs font-medium"
        style={{ color: "var(--v2-ink3)" }}
      >
        Menyiapkan papan Kanban…
      </div>
    ),
  },
);

export function V2DeferredKanbanBoard(props: ComponentProps<typeof V2KanbanBoard>) {
  return <LazyKanbanBoard {...props} />;
}
