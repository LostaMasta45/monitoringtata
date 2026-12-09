"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";

export function PreviewScopeBar({ summary, children }: { summary: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return <div className="preview-scope-bar">
    <button type="button" className="preview-scope-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>
      <SlidersHorizontal aria-hidden="true" className="size-4" /><span>Cakupan</span><span className="preview-scope-current">{summary}</span><ChevronDown aria-hidden="true" className="size-4" style={{ transform: open ? "rotate(180deg)" : undefined }} />
    </button>
    <div id={id} className="preview-scope-content" data-open={open}>{children}</div>
  </div>;
}
