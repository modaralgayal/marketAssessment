import { useEffect, type RefObject } from "react";

/**
 * Calls `onOutside` when a mousedown lands outside `ref` while `active` is true.
 * Shared by the dropdown primitives (form, marketing) so the document listener
 * is attached and cleaned up in one place.
 */
export function useClickOutside(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  onOutside: () => void,
) {
  useEffect(() => {
    if (!active) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onOutside();
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [ref, active, onOutside]);
}
