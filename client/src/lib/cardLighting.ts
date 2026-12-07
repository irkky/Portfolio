import type { PointerEvent } from "react";

const pointerMotion = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

export function trackCardLight(event: PointerEvent<HTMLDivElement>, tilt = false) {
  if (event.pointerType !== "mouse" || !window.matchMedia(pointerMotion).matches) return;

  const card = event.currentTarget;
  const bounds = card.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
  const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));

  card.style.setProperty("--card-spotlight-x", `${x * 100}%`);
  card.style.setProperty("--card-spotlight-y", `${y * 100}%`);
  card.dataset.pointerLit = "";

  if (tilt) {
    const pitch = 1 - 2 * y;
    const yaw = 2 * x - 1;
    const magnitude = Math.min(1, Math.hypot(pitch, yaw));
    card.style.setProperty("--project-tilt", `${pitch} ${yaw} 0 ${magnitude * 5}deg`);
  }
}

export function clearCardLight(event: PointerEvent<HTMLDivElement>) {
  delete event.currentTarget.dataset.pointerLit;
}
