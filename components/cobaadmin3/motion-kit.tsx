"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type GsapModule = typeof import("gsap").default;

let gsapPromise: Promise<GsapModule> | null = null;
function loadGsap(): Promise<GsapModule> {
  if (!gsapPromise) {
    gsapPromise = import("gsap").then((m) => m.default);
  }
  return gsapPromise;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function runOnIdle(cb: () => void): () => void {
  const ric = (
    window as Window & {
      requestIdleCallback?: (fn: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    }
  ).requestIdleCallback;

  if (typeof ric === "function") {
    const id = ric(cb, { timeout: 280 });
    return () => {
      (window as Window & { cancelIdleCallback?: (h: number) => void }).cancelIdleCallback?.(id);
    };
  }
  const timer = window.setTimeout(cb, 160);
  return () => window.clearTimeout(timer);
}

function observeOnce(el: Element, cb: () => void): () => void {
  const rect = el.getBoundingClientRect();
  // Skip hidden responsive duplicates (e.g. md:hidden / hidden lg:flex) to avoid wasted work
  if (rect.width === 0 && rect.height === 0) {
    return () => {};
  }

  if (typeof IntersectionObserver === "undefined") {
    return runOnIdle(cb);
  }
  if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
    return runOnIdle(cb);
  }
  let cancelIdle: (() => void) | undefined;
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        cancelIdle = runOnIdle(cb);
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -24px 0px" },
  );
  io.observe(el);
  return () => {
    io.disconnect();
    cancelIdle?.();
  };
}

const idFormatter0 = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

/**
 * Smooth GSAP Rupiah counter.
 * SSR renders the exact final formatted string immediately (zero LCP delay & zero CLS),
 * then GSAP glides smoothly into the final figure once hydrated / in viewport.
 */
export function V3MoneyCounter({
  value,
  initialText,
  className,
  style,
  title,
  duration = 0.72,
  delay = 0,
}: {
  value: string | number;
  initialText: string;
  className?: string;
  style?: CSSProperties;
  title?: string;
  duration?: number;
  delay?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const numeric = Number(typeof value === "string" ? value.replace(/[^0-9.-]/g, "") : value);
    if (!Number.isFinite(numeric) || numeric <= 0) return;

    let killed = false;
    let tween: { kill: () => void } | undefined;

    const cleanup = observeOnce(el, () => {
      void loadGsap().then((gsap) => {
        if (killed || !ref.current) return;
        const startVal = numeric * 0.68;
        const proxy = { v: startVal };
        tween = gsap.to(proxy, {
          v: numeric,
          duration,
          delay,
          ease: "power3.out",
          onUpdate: () => {
            if (ref.current) {
              ref.current.textContent = `Rp ${idFormatter0.format(Math.round(proxy.v))}`;
            }
          },
          onComplete: () => {
            if (ref.current) ref.current.textContent = initialText;
          },
        });
      });
    });

    return () => {
      killed = true;
      cleanup();
      tween?.kill();
    };
  }, [value, initialText, duration, delay]);

  return (
    <span ref={ref} className={className} style={style} title={title}>
      {initialText}
    </span>
  );
}

/**
 * Smooth GSAP numeric / percentage counter.
 * SSR renders final exact text immediately (zero CLS/LCP impact).
 */
export function V3NumberCounter({
  value,
  initialText,
  prefix = "",
  suffix = "",
  decimals = 0,
  className,
  style,
  duration = 0.65,
  delay = 0,
}: {
  value: number | null;
  initialText: string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
  style?: CSSProperties;
  duration?: number;
  delay?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || value === null || !Number.isFinite(value) || value <= 0 || prefersReducedMotion()) return;

    let killed = false;
    let tween: { kill: () => void } | undefined;
    const fmt = new Intl.NumberFormat("id-ID", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });

    const cleanup = observeOnce(el, () => {
      void loadGsap().then((gsap) => {
        if (killed || !ref.current) return;
        const proxy = { v: value * 0.35 };
        tween = gsap.to(proxy, {
          v: value,
          duration,
          delay,
          ease: "power3.out",
          onUpdate: () => {
            if (!ref.current) return;
            const formatted =
              decimals === 0 ? fmt.format(Math.round(proxy.v)) : fmt.format(proxy.v);
            ref.current.textContent = `${prefix}${formatted}${suffix}`;
          },
          onComplete: () => {
            if (ref.current) ref.current.textContent = initialText;
          },
        });
      });
    });

    return () => {
      killed = true;
      cleanup();
      tween?.kill();
    };
  }, [value, initialText, prefix, suffix, decimals, duration, delay]);

  return (
    <span ref={ref} className={className} style={style}>
      {initialText}
    </span>
  );
}

/**
 * GPU-composited horizontal progress bar using transform: scaleX(...) with origin-left.
 * SSR renders at full final width so there is zero layout shift; GSAP animates scaleX on reveal.
 */
export function V3AnimatedBar({
  percent,
  minVisiblePercent = 4,
  barClassName,
  barStyle,
  trackClassName,
  trackStyle,
  delay = 0,
}: {
  percent: number;
  minVisiblePercent?: number;
  barClassName?: string;
  barStyle?: CSSProperties;
  trackClassName?: string;
  trackStyle?: CSSProperties;
  delay?: number;
}) {
  const fillRef = useRef<HTMLDivElement>(null);
  const clamped = Math.min(100, Math.max(0, percent));
  const widthPct = clamped > 0 ? Math.max(minVisiblePercent, clamped) : 0;

  useEffect(() => {
    const el = fillRef.current;
    if (!el || widthPct <= 0 || prefersReducedMotion()) return;

    let killed = false;
    let tween: { kill: () => void } | undefined;

    const cleanup = observeOnce(el, () => {
      void loadGsap().then((gsap) => {
        if (killed || !fillRef.current) return;
        tween = gsap.fromTo(
          fillRef.current,
          { scaleX: 0.14 },
          {
            scaleX: 1,
            duration: 0.78,
            delay,
            ease: "power3.out",
            clearProps: "transform",
          },
        );
      });
    });

    return () => {
      killed = true;
      cleanup();
      tween?.kill();
    };
  }, [widthPct, delay]);

  return (
    <div
      className={cn("w-full overflow-hidden rounded-full", trackClassName)}
      style={trackStyle}
    >
      <div
        ref={fillRef}
        className={cn("h-full origin-left rounded-full will-change-transform", barClassName)}
        style={{ ...barStyle, width: `${widthPct}%` }}
      />
    </div>
  );
}

/**
 * Smooth GSAP SVG arc / circular ring strokeDashoffset sweep.
 */
export function V3AnimatedArc({
  d,
  cx,
  cy,
  r,
  circumference,
  percent,
  stroke = "currentColor",
  strokeWidth = 10,
  transform,
  delay = 0.06,
}: {
  d?: string;
  cx?: number;
  cy?: number;
  r?: number;
  circumference: number;
  percent: number;
  stroke?: string;
  strokeWidth?: number;
  transform?: string;
  delay?: number;
}) {
  const pathRef = useRef<SVGPathElement>(null);
  const circleRef = useRef<SVGCircleElement>(null);
  const targetOffset = circumference * (1 - Math.min(100, Math.max(0, percent)) / 100);

  useEffect(() => {
    const el = d ? pathRef.current : circleRef.current;
    if (!el || prefersReducedMotion()) return;

    let killed = false;
    let tween: { kill: () => void } | undefined;

    const cleanup = observeOnce(el, () => {
      void loadGsap().then((gsap) => {
        if (killed) return;
        const target = d ? pathRef.current : circleRef.current;
        if (!target) return;
        tween = gsap.fromTo(
          target,
          { strokeDashoffset: circumference },
          {
            strokeDashoffset: targetOffset,
            duration: 0.92,
            delay,
            ease: "power3.out",
          },
        );
      });
    });

    return () => {
      killed = true;
      cleanup();
      tween?.kill();
    };
  }, [d, circumference, targetOffset, delay]);

  if (d) {
    return (
      <path
        ref={pathRef}
        d={d}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={targetOffset}
      />
    );
  }

  return (
    <circle
      ref={circleRef}
      cx={cx}
      cy={cy}
      r={r}
      fill="none"
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeDasharray={circumference}
      strokeDashoffset={targetOffset}
      transform={transform}
    />
  );
}

/**
 * Animated dashed trend curve for FigCraft Rata-rata Progres bento card.
 */
export function V3AnimatedTrendCurve({ className }: { className?: string }) {
  const pathRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const el = pathRef.current;
    if (!el || prefersReducedMotion()) return;

    let killed = false;
    let tl: { kill: () => void } | undefined;

    const cleanup = observeOnce(el, () => {
      void loadGsap().then((gsap) => {
        if (killed || !pathRef.current) return;
        const timeline = gsap.timeline();
        timeline.fromTo(
          pathRef.current,
          { strokeDashoffset: 36 },
          { strokeDashoffset: 0, duration: 0.9, ease: "power2.out" },
        );
        if (dotRef.current) {
          timeline.fromTo(
            dotRef.current,
            { scale: 0.5, transformOrigin: "center center" },
            { scale: 1, duration: 0.45, ease: "back.out(2)" },
            "-=0.3",
          );
        }
        tl = timeline;
      });
    });

    return () => {
      killed = true;
      cleanup();
      tl?.kill();
    };
  }, []);

  return (
    <svg
      viewBox="0 0 132 34"
      className={cn("my-2 h-8 w-full overflow-visible", className)}
      fill="none"
      aria-hidden="true"
    >
      <path
        ref={pathRef}
        d="M6 26 C 28 12, 44 20, 68 15 C 90 10, 106 8, 124 8"
        stroke="currentColor"
        strokeOpacity="0.9"
        strokeWidth="2.2"
        strokeDasharray="4 4"
        strokeLinecap="round"
      />
      <circle cx="6" cy="26" r="4" fill="currentColor" />
      <circle ref={dotRef} cx="124" cy="8" r="3" fill="currentColor" />
    </svg>
  );
}

/**
 * Subtle GPU-composited card settle motion.
 * Never sets opacity: 0 on SSR so LCP elements paint immediately without penalty.
 */
export function V3CardMotion({
  children,
  className,
  delay = 0,
  y = 10,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    let killed = false;
    let tween: { kill: () => void } | undefined;

    const cleanup = observeOnce(el, () => {
      void loadGsap().then((gsap) => {
        if (killed || !ref.current) return;
        tween = gsap.fromTo(
          ref.current,
          { y },
          {
            y: 0,
            duration: 0.52,
            delay,
            ease: "power3.out",
            clearProps: "transform",
          },
        );
      });
    });

    return () => {
      killed = true;
      cleanup();
      tween?.kill();
    };
  }, [delay, y]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
