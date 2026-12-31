import { useContext, useEffect, useReducer, useRef } from "react";
import { AssistantContext } from "./assistant/AssistantInteraction";
import type { OrbitListener, OrbitRef } from "./BlackHoleBackground";
import { createAstronaut } from "@/lib/astronautModel";
import { AstronautBehavior, flightArea, type AssistantGesture, type FlightArea } from "@/lib/astronautBehavior";

interface Press {
  id: number;
  touch: boolean;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  lastX: number;
  lastY: number;
  lastTime: number;
  vx: number;
  vy: number;
  dragging: boolean;
}

export default function FloatingAstronaut({ observer }: { observer: OrbitRef }) {
  const ref = useRef<HTMLButtonElement>(null);
  const assistant = useContext(AssistantContext);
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
    const pilot = new AstronautBehavior();
    let area: FlightArea | null = null;
    let model: ReturnType<typeof createAstronaut> | undefined;
    let press: Press | null = null;
    let suppressClick = false;
    let waveTimer = 0;
    let pointerX = Infinity, pointerY = Infinity;
    let hovering = false;
    let focused = false;
    let lost = false;
    let cue: (AssistantGesture & { startedAt: number; overlay: HTMLElement; left: number; top: number }) | undefined;
    const stopCue = () => {
      cue?.overlay.style.removeProperty("--ai-spot");
      cue = undefined;
    };
    if (assistant) assistant.acknowledge = ({ startedAt, panel, header, overlay }) => {
      if (!model || !area || lost || press || motion.matches || !pilot.canAcknowledge() ||
          button.style.opacity !== "1" || button.style.visibility !== "visible") return;
      const rect = canvas.getBoundingClientRect();
      // Allow for the panel's entrance transform and a little orbital drift.
      if (rect.top < 64 || rect.left < 0 || rect.bottom > innerHeight || rect.right > innerWidth ||
          (rect.right + 20 > panel.left && rect.bottom + 20 > panel.top)) return;
      const { left, top } = hero.getBoundingClientRect();
      const dx = header.left + 36 - (left + pilot.x);
      const dy = header.top + header.height / 2 - (top + pilot.y);
      const distance = Math.max(1, Math.hypot(dx, dy));
      cue = {
        age: 0, startedAt, overlay, left, top,
        lookX: .78 * dx / distance, lookY: Math.max(-.85, Math.min(.45, 2 * dy / distance - .35)),
      };
      return stopCue;
    };
    window.addEventListener("scroll", stopCue, options);
    window.addEventListener("resize", stopCue, options);

    const render: OrbitListener = (now, orbit, pulseAge, pullback, meteor) => {
      if (!model || !area || lost) return;
      if (cue) {
        cue.age = (performance.now() - cue.startedAt) / 1000;
        if (!assistant?.open || cue.age >= 2.2 || pulseAge < 1.8 || press || !pilot.canAcknowledge()) stopCue();
      }
      const intro = pilot.step(area, now, pulseAge, pullback, meteor, pointerX, pointerY,
        hovering || focused, motion.matches, assistant?.open, cue);
      if (cue) {
        const strength = Math.min(1, cue.age / .25, (2.2 - cue.age) / .48);
        const center = `${cue.left + pilot.x}px ${cue.top + pilot.y}px`;
        cue.overlay.style.setProperty("--ai-spot",
          `radial-gradient(circle ${area.size * .76}px at ${center}, rgba(0,0,0,${1 - .87 * strength}) 48%, black 100%)`);
      }
      button.style.transform = `translate3d(${pilot.x}px, ${pilot.y}px, 0) translate(-50%, -50%)`;
      button.style.opacity = String(intro);
      button.style.visibility = intro > 0 ? "visible" : "hidden";
      if (motion.matches && waveTimer) pilot.pose.lift = 1;
      model.draw(now, orbit, pullback, pilot.pose);
    };

    const endPress = (event?: PointerEvent) => {
      if (!press || (event && event.pointerId !== press.id)) return;
      const { id, dragging, lastTime, vx, vy } = press;
      press = null;
      delete button.dataset.dragging;
      if (dragging) {
        const coast = event?.type === "pointerup" && event.timeStamp - lastTime < 100;
        pilot.release(coast ? vx : 0, coast ? vy : 0);
        suppressClick = true;
      }
      if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
    };

    const resize = () => {
      if (lost) return;
      endPress();
      const bounds = hero.getBoundingClientRect();
      const obstacles = Array.from(content.querySelectorAll(
        ".hero-title > .blur-text-word, .hero-name, .hero-role, .hero-description, .hero-cta"
      ), el => {
        const rect = el.getBoundingClientRect();
        return { left: rect.left - bounds.left, top: rect.top - bounds.top };
      });
      area = flightArea(bounds.width, bounds.height, obstacles);
      if (!area) {
        stopCue();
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
      button.dataset.movable = String(!motion.matches && area.right - area.margin >= 10);
      model.resize(area.size);
      if (motion.matches) render(0, 0, Infinity, 0, null);
    };

    button.addEventListener("pointerenter", event => { hovering = event.pointerType === "mouse"; }, options);
    button.addEventListener("pointerleave", () => { hovering = false; }, options);
    button.addEventListener("focus", () => { focused = button.matches(":focus-visible"); }, options);
    button.addEventListener("blur", () => { focused = false; }, options);
    hero.addEventListener("pointerdown", () => { suppressClick = false; }, { ...options, capture: true });
    button.addEventListener("pointerdown", event => {
      if (press || !event.isPrimary || event.button !== 0 || !area || button.dataset.movable !== "true") return;
      const { pointerId: id, clientX: x, clientY: y } = event;
      button.setPointerCapture(id);
      press = {
        id, touch: event.pointerType === "touch", startX: x, startY: y, originX: pilot.x, originY: pilot.y,
        lastX: x, lastY: y, lastTime: event.timeStamp, vx: 0, vy: 0, dragging: false,
      };
    }, options);
    button.addEventListener("pointermove", event => {
      if (!press || press.id !== event.pointerId || !area) return;
      const dx = event.clientX - press.startX, dy = event.clientY - press.startY;
      if (!press.dragging) {
        if (press.touch ? Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) : Math.hypot(dx, dy) < 6) return;
        press.dragging = true;
        button.dataset.dragging = "true";
      }
      const seconds = Math.max(.008, (event.timeStamp - press.lastTime) / 1000);
      press.vx = (event.clientX - press.lastX) / seconds;
      press.vy = press.touch ? 0 : (event.clientY - press.lastY) / seconds;
      press.lastX = event.clientX;
      press.lastY = event.clientY;
      press.lastTime = event.timeStamp;
      pilot.drag(area, press.originX + dx, press.originY + (press.touch ? 0 : dy));
    }, options);
    button.addEventListener("pointerup", endPress, options);
    button.addEventListener("pointercancel", endPress, options);
    button.addEventListener("lostpointercapture", endPress, options);
    // Only suppress the compatibility click from the drag, never a keyboard wave.
    hero.addEventListener("click", event => {
      if (!event.detail || !suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }, { capture: true, signal: events.signal });
    button.addEventListener("click", () => {
      if (!motion.matches) return pilot.greet();
      clearTimeout(waveTimer);
      waveTimer = window.setTimeout(() => {
        waveTimer = 0;
        if (motion.matches) render(0, 0, Infinity, 0, null);
      }, 1800);
      render(0, 0, Infinity, 0, null);
    }, options);
    button.addEventListener("keydown", event => {
      if (!area || motion.matches || press || event.altKey || event.ctrlKey || event.metaKey) return;
      const dx = Number(event.key === "ArrowRight") - Number(event.key === "ArrowLeft");
      const dy = Number(event.key === "ArrowDown") - Number(event.key === "ArrowUp");
      if (!dx && !dy) return;
      event.preventDefault();
      const step = area.phone ? 10 : 24;
      pilot.drag(area, pilot.x + dx * step, pilot.y + dy * step);
      pilot.release(dx * step * 3, dy * step * 3);
    }, { signal: events.signal });
    hero.addEventListener("pointermove", event => {
      if (motion.matches || event.pointerType !== "mouse" || press) return;
      const box = hero.getBoundingClientRect();
      pointerX = event.clientX - box.left;
      pointerY = event.clientY - box.top;
    }, options);
    const leave = () => {
      pointerX = pointerY = Infinity;
      hovering = false;
    };
    hero.addEventListener("pointerleave", leave, options);
    const cancel = () => {
      stopCue();
      endPress();
      leave();
    };
    window.addEventListener("blur", cancel, options);
    document.addEventListener("visibilitychange", cancel, options);
    canvas.addEventListener("webglcontextlost", event => {
      event.preventDefault();
      cancel();
      lost = true;
      button.style.visibility = "hidden";
    }, { signal: events.signal });
    canvas.addEventListener("webglcontextrestored", restore, options);
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(hero);
    sizeObserver.observe(content);
    document.fonts.addEventListener("loadingdone", resize, options);
    motion.addEventListener("change", () => {
      clearTimeout(waveTimer);
      waveTimer = 0;
      cancel();
      resize();
    }, options);
    observer.current = render;
    return () => {
      if (assistant) delete assistant.acknowledge;
      stopCue();
      observer.current = null;
      sizeObserver.disconnect();
      clearTimeout(waveTimer);
      events.abort();
      endPress();
      model?.dispose();
    };
  }, [assistant, observer, version]);

  return (
    <button ref={ref} className="hero-astronaut" type="button" aria-label="Wave to the astronaut"
      aria-description="Click or tap to wave. Drag or use the arrow keys to move the astronaut when motion is enabled.">
      <canvas aria-hidden="true" />
    </button>
  );
}
