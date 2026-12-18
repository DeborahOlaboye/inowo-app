"use client";

import { useEffect } from "react";

const MESSAGE = "You have unsaved changes. Leave this page and discard them?";

// Several dirty forms can be mounted at once; a link click is confirmed once.
const approved = new WeakSet<Event>();

/**
 * While `dirty`, asks before the user leaves: `beforeunload` covers reload,
 * close and external navigation; a capture-phase click listener covers
 * in-app links, because the App Router has no navigation-blocking API.
 * Back/forward is not intercepted.
 */
export function useUnsavedChangesGuard(dirty: boolean): void {
  useEffect(() => {
    if (!dirty) return;

    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || approved.has(event)) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      if ((link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const to = new URL(link.href);
      if (to.origin !== location.origin) return; // beforeunload handles these
      if (to.pathname === location.pathname && to.search === location.search) return;

      if (window.confirm(MESSAGE)) {
        approved.add(event);
      } else {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);
}
