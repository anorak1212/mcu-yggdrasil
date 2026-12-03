import { useEffect, useState } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

/** Una sola fuente de verdad para el movimiento: si el sistema lo pide, no se mueve nada. */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia(QUERY).matches,
  );

  useEffect(() => {
    const media = window.matchMedia(QUERY);
    const sync = () => setReduced(media.matches);
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  return reduced;
}

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
