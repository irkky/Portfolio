import { useEffect, useReducer, useRef } from "react";
import type { OrbitListener, OrbitRef } from "./BlackHoleBackground";
import { createAstronaut } from "@/lib/astronautModel";

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

// Find a rectangle for the entire range of motion, including the raised hand.
// Measure the rendered words because the hero can wrap differently after font load.
function placement(hero: HTMLElement, content: HTMLElement) {
  const bounds = hero.getBoundingClientRect();
  const { width, height } = bounds;
  const phone = width < 640;
  const heightGoal = phone ? clamp(width * .17, 54, 74)
    : width < 1024 ? clamp(width * .115, 90, 110) : clamp(width * .091, 120, 150);
  const obstacles = Array.from(content.querySelectorAll(
    ".hero-title > .blur-text-word, .hero-name, .hero-role, .hero-description, .hero-cta"
  ), el => el.getBoundingClientRect());

  for (let size = Math.round(heightGoal * 1.2); size >= 64; size -= 6) {
    const margin = 16 + size / 2;
    const x = Math.max(margin + (phone ? 6 : 20), width * .14);
    const right = Math.min(width - margin, x + (phone ? 11 : 52));
    if (right < x) continue;
    const ceiling = obstacles.reduce((bottom, rect) => {
      if (rect.left - bounds.left >= right + margin) return bottom;
      return Math.min(bottom, rect.top - bounds.top - margin);
    }, height - margin);
    if (ceiling < margin) continue;
    // Leave travel on both sides of the resting point, even on short screens.
    const travel = Math.min(phone ? 6 : 20, (ceiling - margin) / 2);
    const y = clamp(height * (phone ? .105 : .19), margin + travel, ceiling - travel);
    return { size, x, y, margin, right, ceiling, phone };
  }
  return null;
}

export default function FloatingAstronaut({ observer }: { observer: OrbitRef }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [version, restore] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    const button = ref.current;
    const canvas = button?.querySelector("canvas");
    const hero = button?.parentElement;
    const content = hero?.querySelector<HTMLElement>(".hero-content");
    if (!button || !canvas || !hero || !content) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const events = new AbortController();
    const options = { signal: events.signal, passive: true };
    let area: ReturnType<typeof placement> = null;
    let model: ReturnType<typeof createAstronaut> | undefined;
    let time = 0;
    let start = -Infinity;
    let waveAt = -Infinity;
    let waveTimer = 0;
    let lookX = 0, lookY = 0;
    let pointerX = Infinity, pointerY = Infinity;
    let hovering = false;
    let lost = false;

    const render: OrbitListener = (now, orbit, pulseAge, pullback) => {
      if (!model || !area || lost) return;
      const { x, y, size, margin, right, ceiling, phone } = area;
      const still = motion.matches;
      if (now < time) {
        start = -Infinity;
        waveAt = -Infinity;
      }
      const dt = clamp(now - time, 0, .1);
      time = now;
      if (start === -Infinity) start = now;
      const intro = still ? 1 : clamp((now - start - .45) / .9, 0, 1);
      const phase = Math.min(1, pulseAge / 1.5);
      const pull = phase === 1 ? 0 : Math.sin(phase * Math.PI) * Math.exp(-phase * 1.3) * 1.8;
      const wave = clamp((time - waveAt) / 1.8, 0, 1);
      const dx = pointerX - x, dy = pointerY - y;
      const distance = Math.hypot(dx, dy);
      const proximity = Math.max(0, 1 - distance / (size * 1.6));
      const facing = hovering || wave < 1 || button.matches(":focus-visible");
      const ease = 1 - Math.exp(-dt * 5);
      lookX += ((facing ? -1 : clamp(dx / size, -1, 1) * proximity) - lookX) * ease;
      lookY += ((facing ? -.7 : clamp(dy / size, -1, 1) * proximity) - lookY) * ease;
      const move = still ? 0 : phone ? .28 : 1;
      const driftX = 17 * Math.sin(time * .43) + pull * 37 - 10 * lookX - 25 * (1 - intro);
      const driftY = 13 * Math.sin(time * .67) + pull * 17 - 7 * lookY + 30 * pullback;
      const left = clamp(x + move * driftX, margin, right);
      const top = clamp(y + move * driftY, margin, ceiling);
      button.style.transform = `translate3d(${left}px, ${top}px, 0) translate(-50%, -50%)`;
      button.style.opacity = String(intro);
      button.style.visibility = intro > 0 ? "visible" : "hidden";
      model.draw(time, orbit, still ? 0 : lookX, still ? 0 : lookY, wave, pull, pullback);
    };

    function resize() {
      if (lost || !button || !canvas || !hero || !content) return;
      area = placement(hero, content);
      if (!area) {
        button.style.visibility = "hidden";
        return;
      }
      if (!model) {
        const attributes = { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" } as const;
        if (!canvas.getContext("webgl2", attributes) && !canvas.getContext("webgl", attributes)) return;
        try {
          model = createAstronaut(canvas, area.phone);
        } catch {
          // Keep the hero usable when the browser cannot allocate another renderer.
          return;
        }
      }
      button.style.width = `${Math.max(44, area.size * .7)}px`;
      button.style.height = `${area.size}px`;
      model.resize(area.size);
      if (motion.matches) render(0, 0, Infinity, 0);
    }

    button.addEventListener("pointerenter", () => { hovering = true; }, options);
    button.addEventListener("pointerleave", () => { hovering = false; }, options);
    button.addEventListener("click", () => {
      clearTimeout(waveTimer);
      waveAt = time;
      if (motion.matches) {
        // A still greeting acknowledges keyboard and touch without animation.
        waveAt = time - .9;
        render(0, 0, Infinity, 0);
        waveTimer = window.setTimeout(() => {
          waveAt = -Infinity;
          if (motion.matches) render(0, 0, Infinity, 0);
        }, 1800);
      }
    }, options);
    hero.addEventListener("pointermove", event => {
      if (motion.matches || event.pointerType !== "mouse") return;
      const box = hero.getBoundingClientRect();
      pointerX = event.clientX - box.left;
      pointerY = event.clientY - box.top;
    }, options);
    hero.addEventListener("pointerleave", () => {
      pointerX = pointerY = Infinity;
    }, options);
    canvas.addEventListener("webglcontextlost", event => {
      event.preventDefault();
      lost = true;
      button.style.visibility = "hidden";
    }, { signal: events.signal });
    canvas.addEventListener("webglcontextrestored", restore, options);
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(hero);
    sizeObserver.observe(content);
    motion.addEventListener("change", resize, options);
    observer.current = render;
    return () => {
      observer.current = null;
      sizeObserver.disconnect();
      clearTimeout(waveTimer);
      events.abort();
      model?.dispose();
    };
  }, [observer, version]);

  return (
    <button ref={ref} className="hero-astronaut" type="button" aria-label="Wave to the astronaut">
      <canvas aria-hidden="true" />
    </button>
  );
}
