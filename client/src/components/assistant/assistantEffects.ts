import type { PointerEvent } from "react";

const animatedPointer = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";
const usesMouse = (event: PointerEvent<HTMLElement>) => event.pointerType === "mouse" && matchMedia(animatedPointer).matches;

// Small, local adaptations of React Bits Magnet and Border Glow.
// MIT + Commons Clause; see /licenses/react-bits-gooey-nav.txt.
export function magnetMove(event: PointerEvent<HTMLElement>) {
  if (!usesMouse(event)) return;
  const bounds = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--magnet-x", `${(event.clientX - bounds.left - bounds.width / 2) * 0.13}px`);
  event.currentTarget.style.setProperty("--magnet-y", `${(event.clientY - bounds.top - bounds.height / 2) * 0.13}px`);
}

export function magnetReset(event: PointerEvent<HTMLElement>) {
  event.currentTarget.style.removeProperty("--magnet-x");
  event.currentTarget.style.removeProperty("--magnet-y");
}

export function glowMove(event: PointerEvent<HTMLElement>) {
  if (!usesMouse(event)) return;
  const bounds = event.currentTarget.getBoundingClientRect();
  const x = event.clientX - bounds.left;
  const y = event.clientY - bounds.top;
  const edge = Math.min(x, y, bounds.width - x, bounds.height - y);
  const style = event.currentTarget.style;
  style.setProperty("--ai-glow-x", `${x}px`);
  style.setProperty("--ai-glow-y", `${y}px`);
  style.setProperty("--ai-glow-strength", String(Math.max(0, Math.min(1, 1 - edge / 115))));
}

export function glowReset(event: PointerEvent<HTMLElement>) {
  event.currentTarget.style.removeProperty("--ai-glow-strength");
}
