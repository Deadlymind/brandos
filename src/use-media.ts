"use client";
import { useCallback, useSyncExternalStore } from "react";

/** Whether a media query matches. False while the page is built on the server. */
export function useMedia(query: string): boolean {
  const listen = useCallback(
    (change: () => void) => {
      const media = matchMedia(query);
      media.addEventListener("change", change);
      return () => media.removeEventListener("change", change);
    },
    [query],
  );
  return useSyncExternalStore(
    listen,
    () => matchMedia(query).matches,
    () => false,
  );
}
