import { useEffect, useRef } from "react";
import { createBrainMask, maskHeight, maskWidth, neuralNodes } from "./neuralBrainMask";

const alphabet = ".:+=xX01#@";
const palettes = {
  dark: ["#35629d", "#4d8fda", "#87dafb", "#edfaff"],
  light: ["#6888bd", "#315daa", "#086680", "#1d3765"],
};
const introDuration = 1.65;
const clamp = (value: number) => Math.min(1, Math.max(0, value));

interface Glyph {
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  delay: number;
  seed: number;
  intensity: number;
  character: number;
  tint: number;
  circuit: number;
  phase: number;
}

interface Scene {
  width: number;
  height: number;
  stepX: number;
  stepY: number;
  spriteWidth: number;
  spriteHeight: number;
  field: Glyph[];
  atlas: HTMLCanvasElement;
  still: HTMLCanvasElement;
}

interface Point {
  x: number;
  y: number;
}

function noise(x: number, y: number) {
  const seed = Math.imul(x + 31, 374761393) + Math.imul(y + 17, 668265263);
  return ((Math.imul(seed ^ (seed >>> 13), 1274126177) >>> 0) % 10000) / 10000;
}

function readTheme() {
  const root = document.documentElement;
  const explicit = root.dataset.theme;
  if (explicit === "light" || root.classList.contains("light")) return "light";
  if (explicit === "dark" || root.classList.contains("dark")) return "dark";
  const scheme = getComputedStyle(root).colorScheme;
  if (scheme === "dark" || scheme === "light") return scheme;
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function makeField(width: number, height: number, stepX: number, stepY: number, mask: ImageData) {
  const glyphs: Glyph[] = [];
  const mobile = width < 640;
  const artWidth = width * (mobile ? 1.01 : 0.89);
  const artHeight = Math.min(artWidth * 0.66, height * 0.91);
  const artLeft = (width - artWidth) / 2;
  const artTop = height * (mobile ? 0.28 : 0.49) - artHeight / 2;

  for (let row = 0, y = stepY / 2; y < height; row++, y += stepY) {
    for (let col = 0, x = stepX / 2; x < width; col++, x += stepX) {
      const u = (x - artLeft) / artWidth;
      const v = (y - artTop) / artHeight;
      const sampleX = Math.floor(u * mask.width);
      const sampleY = Math.floor(v * mask.height);
      const insideMask = sampleX >= 0 && sampleX < mask.width && sampleY >= 0 && sampleY < mask.height;
      const index = (sampleY * mask.width + sampleX) * 4;
      const volume = insideMask ? mask.data[index] / 255 : 0;
      const outline = insideMask ? mask.data[index + 1] / 255 : 0;
      const circuit = insideMask ? mask.data[index + 2] / 255 : 0;
      const seed = noise(col, row);
      const solid = volume > 0.47;
      const distance = Math.hypot((u - 0.5) * 1.05, v - 0.47);
      const scatter = clamp((0.86 - distance) * 0.1);
      const density = solid ? (mobile ? 0.76 : 0.9) : volume ** 1.4 * 1.55 + scatter * 0.35;
      if (seed > density && outline < 0.35 && circuit < 0.5) continue;

      const node = solid && neuralNodes.some(([nx, ny]) =>
        Math.abs(u * maskWidth - nx) < 11 && Math.abs(v * maskHeight - ny) < 12,
      );
      const ridges = 0.5 + 0.5 * Math.sin(u * 29 + Math.sin(v * 32) * 1.8 + v * 6);
      const light = clamp(1.12 - distance + (0.5 - v) * 0.16);
      const texture = seed * 0.19 + ridges * 0.16;
      const intensity = solid
        ? clamp(0.19 + texture + light * 0.21 + outline * 0.4 + circuit * 0.32 + (node ? 0.19 : 0))
        : clamp(0.08 + volume * 0.79 + outline * 0.25);
      const character = solid
        ? Math.min(alphabet.length - 1, Math.floor((intensity + (seed - 0.5) * 0.22) * alphabet.length))
        : Math.floor(seed * 7);
      const tint = node ? 3 : circuit > 0.25 || outline > 0.56 ? 2 : solid ? 1 : 0;

      glyphs.push({
        x, y, intensity, character, tint, circuit,
        seed: noise(col + 41, row + 73),
        phase: u * 0.95 + v * 0.43,
        delay: clamp(distance * 0.85 + seed * 0.31) * 0.65,
        fromX: (u - 0.5) * width * 0.2 + (noise(col, row + 16) - 0.5) * width * 0.26,
        fromY: (v - 0.48) * height * 0.17 + (noise(col + 19, row) - 0.5) * artHeight * 0.37,
      });
    }
  }

  return glyphs;
}

function drawGlyph(
  context: CanvasRenderingContext2D,
  scene: Scene,
  x: number,
  y: number,
  character: number,
  tint: number,
  alpha: number,
) {
  const { atlas, spriteWidth, spriteHeight, stepX, stepY } = scene;
  context.globalAlpha = alpha;
  context.drawImage(
    atlas, character * spriteWidth, tint * spriteHeight, spriteWidth, spriteHeight,
    x - stepX / 2, y - stepY / 2, stepX, stepY,
  );
}

function prepareScene(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D, mask: ImageData) {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  const stepY = width < 640 ? 12 : Math.max(10, width / 145);
  const stepX = stepY * 0.69;
  const atlas = document.createElement("canvas");
  const still = document.createElement("canvas");
  const atlasContext = atlas.getContext("2d");
  const stillContext = still.getContext("2d");
  if (!atlasContext || !stillContext) return null;

  const spriteWidth = Math.ceil(stepX * dpr);
  const spriteHeight = Math.ceil(stepY * dpr);
  const colors = palettes[readTheme()];
  atlas.width = spriteWidth * alphabet.length;
  atlas.height = spriteHeight * colors.length;
  atlasContext.font = `500 ${stepY * dpr * 0.96}px Consolas, "Courier New", monospace`;
  atlasContext.textAlign = "center";
  atlasContext.textBaseline = "middle";
  colors.forEach((color, tint) => {
    atlasContext.fillStyle = color;
    for (let i = 0; i < alphabet.length; i++) {
      atlasContext.fillText(alphabet[i], (i + 0.5) * spriteWidth, (tint + 0.54) * spriteHeight);
    }
  });

  canvas.width = still.width = Math.round(width * dpr);
  canvas.height = still.height = Math.round(height * dpr);
  context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  stillContext.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);

  const field = makeField(width, height, stepX, stepY, mask);
  const scene = { width, height, stepX, stepY, spriteWidth, spriteHeight, field, atlas, still };
  field.forEach(({ x, y, character, tint, intensity }) => {
    drawGlyph(stillContext, scene, x, y, character, tint, intensity);
  });
  return scene;
}

function renderField(
  context: CanvasRenderingContext2D,
  scene: Scene,
  time: number,
  cursor: (Point & { strength: number }) | null,
  ripple: (Point & { started: number }) | null,
  reduced: boolean,
) {
  context.globalAlpha = 1;
  context.clearRect(0, 0, scene.width, scene.height);
  const assembling = !reduced && time < introDuration;
  if (!assembling) context.drawImage(scene.still, 0, 0, scene.width, scene.height);
  if (reduced) return;

  const reach = Math.min(132, Math.max(72, scene.width * 0.105));
  const age = ripple ? time - ripple.started : 0;
  const wave = ripple && age < 1.25 ? ripple : null;
  const travel = age * Math.max(scene.width, scene.height) * 0.45;
  const tick = Math.floor(time * 11);
  for (const glyph of scene.field) {
    const { x, y, character, intensity, seed, tint } = glyph;
    if (assembling) {
      const settled = clamp((time - glyph.delay) / 0.99);
      const spread = (1 - settled) ** 3;
      const alpha = intensity * (0.12 + 0.88 * settled);
      const symbol = settled > 0.76 ? character : (Math.floor(seed * 190) + tick) % alphabet.length;
      drawGlyph(context, scene, x + glyph.fromX * spread, y + glyph.fromY * spread, symbol, tint, alpha);
      continue;
    }

    const near = cursor
      ? clamp(1 - Math.hypot(x - cursor.x, y - cursor.y) / reach) ** 1.5 * cursor.strength
      : 0;
    const ring = wave
      ? clamp(1 - Math.abs(Math.hypot(x - wave.x, y - wave.y) - travel) / 34) * (1 - age / 1.25)
      : 0;
    const pulse = clamp(1 - Math.abs((glyph.phase - time * 0.15 + 100) % 1 - 0.5) / 0.075) * glyph.circuit;
    const flicker = seed < 0.13 && (time * 0.54 + seed * 69) % 1 < 0.044;
    const active = Math.max(near * 0.64, ring * 0.45, pulse * 0.32, flicker ? 0.10 : 0);
    if (active < 0.09) continue;

    const scramble = flicker || near > 0.34 || ring > 0.36;
    const symbol = scramble ? (Math.floor(seed * 170) + tick) % alphabet.length : character;
    const highlight = active > 0.36 ? 3 : Math.max(tint, 2);
    context.clearRect(x - scene.stepX / 2, y - scene.stepY / 2, scene.stepX, scene.stepY);
    drawGlyph(context, scene, x, y, symbol, highlight, clamp(intensity + active));
  }
  context.globalAlpha = 1;
}

/** A positioned, decorative canvas for a hero or another relative container. */
export default function NeuralASCIIBackground({ onFirstPaint }: { onFirstPaint?: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    const context = canvas?.getContext("2d");
    if (!canvas || !host || !context) {
      onFirstPaint?.();
      return;
    }
    const mask = createBrainMask();
    if (!mask) {
      onFirstPaint?.();
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const scheme = window.matchMedia("(prefers-color-scheme: light)");
    const listeners = new AbortController();
    const passive = { passive: true, signal: listeners.signal };
    const bounds = host.getBoundingClientRect();
    let visible = bounds.bottom > 0 && bounds.top < window.innerHeight;
    let scene: Scene | null = null;
    let needsLayout = true;
    let frame = 0;
    let time = 0;
    let lastPaint: number | null = null;
    let reportPaint = onFirstPaint;
    let pointer: Point | null = null;
    let cursor: (Point & { strength: number }) | null = null;
    let ripple: (Point & { started: number }) | null = null;

    const canDraw = () => visible && !document.hidden;
    const schedule = () => {
      if (!frame && canDraw()) frame = requestAnimationFrame(tick);
    };

    const tick = (now: number) => {
      frame = 0;
      if (!canDraw()) return;
      if (needsLayout) {
        scene = prepareScene(canvas, context, mask);
        needsLayout = false;
        lastPaint = null;
      }
      if (!scene) return;

      const isReduced = reduced.matches;
      if (isReduced) time = Math.max(time, introDuration);
      const interval = scene.width < 640 ? 50 : 1000 / 30;
      if (lastPaint === null || now - lastPaint >= interval || isReduced) {
        const delta = lastPaint === null ? 0 : Math.min((now - lastPaint) / 1000, 0.1);
        time += delta;
        lastPaint = now;
        if (pointer) {
          const strength = Math.min(1, (cursor?.strength ?? 0) + delta * 7);
          cursor = { ...pointer, strength };
        } else if (cursor) {
          cursor.strength = Math.max(0, cursor.strength - delta * 3);
          if (cursor.strength === 0) cursor = null;
        }
        renderField(context, scene, time, cursor, ripple, isReduced);
        reportPaint?.();
        reportPaint = undefined;
      }
      if (!isReduced) schedule();
    };

    function syncVisibility() {
      lastPaint = null;
      if (canDraw()) {
        schedule();
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
        pointer = cursor = ripple = null;
      }
    }

    const invalidate = () => {
      needsLayout = true;
      schedule();
    };
    const viewport = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      syncVisibility();
    });
    viewport.observe(host);
    const resize = new ResizeObserver(invalidate);
    resize.observe(host);
    const theme = new MutationObserver(invalidate);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });

    const locate = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };

    host.addEventListener("pointermove", (event) => {
      if (!reduced.matches && event.pointerType === "mouse") pointer = locate(event);
    }, passive);
    host.addEventListener("pointerleave", () => { pointer = null; }, passive);
    host.addEventListener("pointerdown", (event) => {
      if (!reduced.matches && event.pointerType === "mouse" && event.button === 0) {
        ripple = { ...locate(event), started: time };
      }
    }, passive);
    document.addEventListener("visibilitychange", syncVisibility, passive);
    window.addEventListener("resize", invalidate, passive);
    reduced.addEventListener("change", syncVisibility, passive);
    scheme.addEventListener("change", invalidate, passive);
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      viewport.disconnect();
      resize.disconnect();
      theme.disconnect();
      listeners.abort();
    };
  }, [onFirstPaint]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-neural-ascii=""
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
    />
  );
}
