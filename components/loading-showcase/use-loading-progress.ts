"use client";

import { useCallback, useEffect, useState } from "react";
import gsap from "gsap";

export interface LoadingPhase {
  until: number;
  label: string;
}

export interface LoadingProgressState {
  /** Integer percentage from 1 to 100 */
  percent: number;
  /** Smooth floating-point progress from 0.01 to 1 */
  ratio: number;
  /** Current status label matching the progress percentage */
  phaseLabel: string;
  /** True once progress reaches 100% */
  isComplete: boolean;
  /** Increments every time the user clicks "Ulangi" */
  runId: number;
  /** Resets to 1% and replays the full motion cleanly */
  replay: () => void;
}

export function useLoadingProgress(
  phases: readonly LoadingPhase[],
  externalSeed = 0,
  durationSec = 3.2
): LoadingProgressState {
  const [localRun, setLocalRun] = useState(0);
  const runId = localRun + externalSeed;

  const [state, setState] = useState<{ percent: number; ratio: number }>({
    percent: 1,
    ratio: 0.01,
  });

  useEffect(() => {
    const proxy = { value: 1 };

    const tl = gsap.timeline({
      onUpdate: () => {
        const clamped = Math.min(100, Math.max(1, proxy.value));
        setState({
          percent: Math.round(clamped),
          ratio: clamped / 100,
        });
      },
      onComplete: () => {
        setState({ percent: 100, ratio: 1 });
      },
    });

    // Organic multi-beat pacing: quick initial burst -> steady data sync -> silky finish to 100%
    tl.to(proxy, {
      value: 34,
      duration: durationSec * 0.28,
      ease: "power2.out",
    })
      .to(proxy, {
        value: 76,
        duration: durationSec * 0.4,
        ease: "sine.inOut",
      })
      .to(proxy, {
        value: 100,
        duration: durationSec * 0.32,
        ease: "power3.out",
      });

    return () => {
      tl.kill();
    };
  }, [runId, durationSec]);

  const replay = useCallback(() => {
    setState({ percent: 1, ratio: 0.01 });
    setLocalRun((prev) => prev + 1);
  }, []);

  const currentPhase =
    phases.find((p) => state.percent <= p.until) ?? phases[phases.length - 1];

  return {
    percent: state.percent,
    ratio: state.ratio,
    phaseLabel: currentPhase?.label ?? "Memuat...",
    isComplete: state.percent >= 100,
    runId,
    replay,
  };
}
