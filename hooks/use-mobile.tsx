import * as React from "react";

const MOBILE_BREAKPOINT = 1024;
export function useIsMobile() {
  const query = "(max-width: " + (MOBILE_BREAKPOINT - 1) + "px)";
  return React.useSyncExternalStore(
    (change) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", change);
      return () => media.removeEventListener("change", change);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
