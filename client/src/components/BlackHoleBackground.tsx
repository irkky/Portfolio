import { rendererColor } from "@/lib/rendererColor";
import type { Meteor } from "@/lib/astronautBehavior";
import { blackHoleLens, lensHeight, lensWidth } from "@/lib/blackHoleLens";
import { useEffect, useReducer, useRef, type MutableRefObject } from "react";
import { usePortfolioInitialization } from "./PortfolioInitialization";
import fragmentSource from "./blackHole.frag?raw";

// Limit high-DPI oversampling to a 4K buffer on desktop and QHD on phones.
const desktopPixelBudget = 3840 * 2160;
const mobilePixelBudget = 1440 * 2560;

function smoothStep(start: number, end: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

const vertexSource = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

function compile(gl: WebGLRenderingContext, kind: number, source: string) {
  const shader = gl.createShader(kind);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function createProgram(gl: WebGLRenderingContext) {
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = vertex && fragment ? gl.createProgram() : null;
  if (program && vertex && fragment) {
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
  }
  if (vertex) gl.deleteShader(vertex);
  if (fragment) gl.deleteShader(fragment);
  if (program && gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  if (program) gl.deleteProgram(program);
  return null;
}

// The noise tile is generated locally. A fixed seed keeps reduced-motion
// frames stable across navigation, resizing, and graphics context recovery.
function noiseTile() {
  const noise = new Uint8Array(32 * 256 * 4);
  let state = 421;
  for (let i = 0; i < noise.length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    noise[i] = state >>> 24;
  }
  return noise;
}

// The astronaut shares the disk clock, including visibility pauses and impulses.
export type OrbitListener = (time: number, orbit: number, pulseAge: number, pullback: number, meteor: Meteor | null) => void;
export type OrbitRef = MutableRefObject<OrbitListener | null>;

export default function BlackHoleBackground({ observer }: { observer: OrbitRef }) {
  const { pending } = usePortfolioInitialization();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [contextVersion, restoreContext] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    if (pending) return;
    const canvas = canvasRef.current;
    const layer = canvas?.parentElement;
    const hero = layer?.parentElement;
    const gl = canvas?.getContext("webgl", { antialias: false, depth: false, premultipliedAlpha: true });
    if (!canvas || !layer || !hero || !gl) return;

    const program = createProgram(gl);
    if (!program) return;
    const triangle = gl.createBuffer();
    const lens = gl.createTexture();
    const noise = gl.createTexture();
    if (!triangle || !lens || !noise) {
      gl.deleteBuffer(triangle);
      gl.deleteTexture(lens);
      gl.deleteTexture(noise);
      gl.deleteProgram(program);
      return;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const resolution = gl.getUniformLocation(program, "u_resolution");
    const center = gl.getUniformLocation(program, "u_center");
    const pullAmount = gl.getUniformLocation(program, "u_pull");
    const pulse = gl.getUniformLocation(program, "u_pulse");
    const time = gl.getUniformLocation(program, "u_time");
    const skyTime = gl.getUniformLocation(program, "u_skyTime");
    const pixelRatio = gl.getUniformLocation(program, "u_pixelRatio");
    const meteor = gl.getUniformLocation(program, "u_meteor");
    const path = gl.getUniformLocation(program, "u_meteorPath");
    const intro = gl.getUniformLocation(program, "u_intro");
    const pointer = gl.getUniformLocation(program, "u_pointer");
    const camera = gl.getUniformLocation(program, "u_camera");
    const detail = gl.getUniformLocation(program, "u_detail");

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, lens);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, lensWidth, lensHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, blackHoleLens());
    gl.uniform1i(gl.getUniformLocation(program, "u_lens"), 0);
    gl.uniform2f(gl.getUniformLocation(program, "u_lensSize"), lensWidth, lensHeight);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, noise);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 32, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, noiseTile());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(gl.getUniformLocation(program, "u_noise"), 1);

    const colors = {
      background: rendererColor("--background", "#0d0b0c"),
      space: rendererColor("--hero-core", "#080808"),
      outer: rendererColor("--hero-plasma", "#8b3514"),
      edge: rendererColor("--hero-edge", "#ff7a27"),
      gas: rendererColor("--hero-gas", "#ffb866"),
      core: rendererColor("--hero-highlight", "#ffe7c2"),
      rim: rendererColor("--hero-rim", "#fff8ed"),
    };
    for (const [name, hex] of Object.entries(colors)) {
      const rgb = parseInt(hex.slice(1), 16);
      gl.uniform3f(gl.getUniformLocation(program, `u_${name}`),
        ((rgb >> 16) & 255) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255);
    }
    const narrow = matchMedia("(max-width: 639px)");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const events = new AbortController();
    const options = { signal: events.signal, passive: true };
    let visible = true;
    let lost = false;
    let dirty = true;
    let frame = 0;
    let previous = 0;
    let elapsed = 0;
    let visibleTime = 0;
    const copy = hero.querySelector<HTMLElement>(".hero-content");
    let skyLimit = 0;
    let meteorStart = 7;
    let meteorDuration = 1;
    let meteorVariation = 0.5;
    let hovering = false;
    let hoverSpeed = 0;
    let targetX = 0;
    let targetY = 0;
    let pointerX = 0;
    let pointerY = 0;
    let height = 1;
    let clickTime = -Infinity;

    function schedule() {
      if (!frame && visible && !document.hidden && !lost) frame = requestAnimationFrame(draw);
    }

    const draw = (timestamp: number) => {
      frame = 0;
      if (!visible || document.hidden || lost) return;
      if (dirty) {
        const width = layer.clientWidth;
        height = layer.clientHeight;
        if (!width || !height) return;
        const budget = width < 640 ? mobilePixelBudget : desktopPixelBudget;
        const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(budget / (width * height)));
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(resolution, canvas.width, canvas.height);
        gl.uniform1f(pixelRatio, scale);
        // Keep the entire streak in the clear sky above the first line of text.
        const clearance = (copy?.offsetTop ?? 0) - 16;
        skyLimit = width >= 350 && clearance >= 60
          ? Math.min(clearance / height, narrow.matches ? 0.11 : 0.18)
          : 0;
        gl.uniform1f(detail, narrow.matches ? 0 : 1);
        gl.uniform2f(center, 0.5, narrow.matches ? 0.28 : 0.5);
      }

      if (dirty || !previous || timestamp - previous >= 32) {
        const still = motion.matches;
        if (previous && !still) {
          const seconds = Math.min(0.1, (timestamp - previous) / 1000);
          visibleTime += seconds;
          const ease = 1 - Math.exp(-seconds * 5);
          pointerX += (targetX - pointerX) * ease;
          pointerY += (targetY - pointerY) * ease;
          const targetSpeed = hovering ? 0.22 : 0;
          hoverSpeed += (targetSpeed - hoverSpeed) * (1 - Math.exp(-seconds * 6));
          elapsed += seconds * (1 + hoverSpeed);
        }
        previous = timestamp;
        gl.uniform2f(pointer, still ? 0 : pointerX, still ? 0 : pointerY);
        // The hero starts flush below the fixed nav. Sample absolute travel so
        // anchor jumps, direction changes and re-entry have no camera lag.
        const progress = still ? 0 : window.scrollY / height;
        const pullback = smoothStep(0.05, 0.5, progress);
        gl.uniform2f(camera, pullback, smoothStep(0.5, 0.85, progress));
        gl.uniform1f(time, still ? 0 : elapsed);
        // Visible seconds exclude background tabs, offscreen time and hover acceleration.
        if (visibleTime >= meteorStart + meteorDuration) {
          meteorStart += 18 + Math.random() * 14;
          meteorDuration = 0.8 + Math.random() * 0.4;
          meteorVariation = Math.random();
        }
        const phase = !still && skyLimit && visibleTime >= meteorStart
          ? (visibleTime - meteorStart) / meteorDuration : 0;
        gl.uniform1f(skyTime, still ? 0 : visibleTime);
        gl.uniform3f(meteor, phase, meteorVariation, skyLimit);
        let streak: Meteor | null = null;
        if (phase > 0 && pullback < 1) {
          // Feed both renderers the same trajectory in top-left, normalized coordinates.
          const fromX = .94 - .055 * meteorVariation;
          const toX = .73 + .05 * meteorVariation;
          const toY = skyLimit * (.76 + .24 * meteorVariation);
          gl.uniform4f(path, fromX, .024, toX, toY);
          streak = { x: fromX + (toX - fromX) * phase, y: .024 + (toY - .024) * phase, phase };
        }
        gl.uniform1f(intro, still ? 1 : Math.min(1, visibleTime / 1.65));
        const age = still ? 1 : Math.min(1, (visibleTime - clickTime) / 1.15);
        const pull = 2.1 * Math.sin(age * 15) * Math.exp(-age * 9) * (1 - age) ** 2;
        gl.uniform1f(pullAmount, pull);
        gl.uniform1f(pulse, age);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (layer.dataset.renderer !== "webgl") layer.dataset.renderer = "webgl";
        observer.current?.(still ? 0 : visibleTime, still ? 0 : elapsed,
          still ? Infinity : visibleTime - clickTime, pullback, streak);
        dirty = false;
      }
      if (!motion.matches) schedule();
    };

    function refresh() {
      dirty = true;
      schedule();
    }

    function activate() {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
      schedule();
    }

    const bounds = hero.getBoundingClientRect();
    visible = bounds.top < innerHeight && bounds.bottom > 0;
    const viewport = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      activate();
    });
    viewport.observe(hero);
    const size = new ResizeObserver(refresh);
    size.observe(layer);
    if (copy) size.observe(copy);
    window.addEventListener("resize", refresh, options);
    motion.addEventListener("change", () => {
      previous = 0;
      refresh();
    }, options);
    document.addEventListener("visibilitychange", activate, options);
    hero.addEventListener("pointerenter", event => {
      hovering = event.pointerType === "mouse";
    }, options);
    hero.addEventListener("pointermove", event => {
      if (!hovering || motion.matches) return;
      targetX = 2 * event.clientX / innerWidth - 1;
      targetY = 2 * event.clientY / innerHeight - 1;
    }, options);
    hero.addEventListener("pointerleave", () => {
      hovering = false;
      targetX = 0;
      targetY = 0;
    }, options);
    hero.addEventListener("click", event => {
      if (motion.matches || !event.detail || !(event.target instanceof Element) ||
          event.target.closest("a, button, input, select, textarea, [role='button'], [contenteditable]")) return;
      clickTime = visibleTime;
      schedule();
    }, options);
    canvas.addEventListener("webglcontextrestored", restoreContext, options);
    canvas.addEventListener("webglcontextlost", event => {
      event.preventDefault();
      lost = true;
      delete layer.dataset.renderer;
      activate();
    }, { signal: events.signal });
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      events.abort();
      viewport.disconnect();
      size.disconnect();
      gl.deleteBuffer(triangle);
      gl.deleteTexture(lens);
      gl.deleteTexture(noise);
      gl.deleteProgram(program);
      delete layer.dataset.renderer;
    };
  }, [pending, contextVersion, observer]);

  return (
    <div className="hero-black-hole" data-black-hole aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
