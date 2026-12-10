// Keyboard and focus rules for a modal window (WAI-ARIA dialog pattern):
//  - focus moves into the window when it opens (to the window itself, so a phone keyboard does not pop up),
//  - Tab and Shift+Tab stay inside the window,
//  - Escape closes it,
//  - the page behind does not scroll,
//  - when it closes, focus returns to the button that opened it (or, if that button is gone, to the
//    first visible element that matches `returnTo`).

import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const isShown = (el: HTMLElement) => el.getClientRects().length > 0;

export function useModalDialog(dialogRef: RefObject<HTMLElement | null>, onClose: () => void, returnTo?: string) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const opener = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
    if (!dialog.contains(document.activeElement)) dialog.focus({ preventScroll: true });

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(isShown);
      if (items.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const outside = !active || !dialog.contains(active) || active === dialog;
      if (event.shiftKey && (active === first || outside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || (outside && active !== dialog))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      const back = opener?.isConnected
        ? opener
        : returnTo ? Array.from(document.querySelectorAll<HTMLElement>(returnTo)).find(isShown) ?? null : null;
      back?.focus({ preventScroll: true });
    };
  }, [dialogRef, returnTo]);
}
