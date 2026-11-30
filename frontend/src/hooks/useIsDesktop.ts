import { useEffect, useState } from "react";

const QUERY = "(min-width: 1024px)";

// Drives the mobile-flow vs. desktop-dashboard split in App.tsx. A JS
// media-query check (rather than rendering both layouts and hiding one with
// CSS) so only one tree mounts at a time -- otherwise things like the
// Confirm screen's "speak the result aloud on mount" effect would fire
// twice (once per hidden copy).
export function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(() => (typeof window !== "undefined" ? window.matchMedia(QUERY).matches : false));

  useEffect(() => {
    const mql = window.matchMedia(QUERY);
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  return isDesktop;
}
