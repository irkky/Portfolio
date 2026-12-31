import { createContext, useContext, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useLocation } from "wouter";

// A one-shot signal. A hero mounted later must never replay an old opening.
export interface AssistantCue {
  startedAt: number;
  panel: DOMRect;
  header: DOMRect;
  overlay: HTMLElement;
}

export interface AssistantInteraction {
  open: boolean;
  acknowledge?: (cue: AssistantCue) => (() => void) | undefined;
}

export const AssistantContext = createContext<AssistantInteraction | null>(null);

export function useAssistantCue(open: boolean, panel: HTMLElement | null, overlay: RefObject<HTMLElement>) {
  const channel = useContext(AssistantContext);
  const [path] = useLocation();
  const last = useRef(-Infinity);
  const cancel = useRef<() => void>();
  const [active, setActive] = useState(false);

  useLayoutEffect(() => {
    if (!channel) return;
    channel.open = open;
    return () => { channel.open = false; };
  }, [channel, open]);

  useLayoutEffect(() => {
    if (!open || !panel || document.hidden) return;
    const startedAt = performance.now();
    if (startedAt - last.current < 4000) return;
    last.current = startedAt;
    setActive(true);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const header = panel.querySelector(".ai-header");
    const cancelGesture = header && overlay.current && !motion.matches && !matchMedia("(max-width: 599px)").matches
      ? channel?.acknowledge?.({
          startedAt, overlay: overlay.current,
          panel: panel.getBoundingClientRect(), header: header.getBoundingClientRect(),
        })
      : undefined;

    const events = new AbortController();
    function finish() {
      if (events.signal.aborted) return;
      cancel.current = undefined;
      events.abort();
      window.clearTimeout(timer);
      cancelGesture?.();
      setActive(false);
    }
    const timer = window.setTimeout(finish, 2200);
    cancel.current = finish;
    const options = { signal: events.signal };
    document.addEventListener("visibilitychange", finish, options);
    window.addEventListener("hashchange", finish, options);
    motion.addEventListener("change", finish, options);
    return finish;
  }, [channel, open, overlay, panel]);

  // A route change can leave the shared layout and dialog mounted.
  useLayoutEffect(() => () => cancel.current?.(), [path]);
  return active && open;
}
