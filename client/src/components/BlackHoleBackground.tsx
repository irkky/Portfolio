import { rendererColor } from "@/lib/rendererColor";
import { useEffect, useRef } from "react";

// Local Ember palette and motion settings for the procedural lens.
const ember = {
  speed: 1,
  zoom: 1.8,
  particleCount: 13,
  orbSize: 0.75,
  glow: 0.08,
  contrast: 3.5,
  distanceFade: 0.35,
  bloom: 1.2,
  ringIntensity: 1,
  opacity: 1,
  cursorInteraction: true,
  cursorIntensity: 1,
  intro: true,
  paused: false,
  dpr: 2,
} as const;
// Limit high-DPI oversampling to a 4K buffer on desktop and QHD on phones.
const desktopPixelBudget = 3840 * 2160;
const mobilePixelBudget = 1440 * 2560;

const vertexSource = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const fragmentSource = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  uniform vec2 u_resolution;
  uniform vec2 u_center;
  uniform float u_pull;
  uniform float u_time;
  uniform float u_intro;
  uniform float u_zoom;
  uniform float u_particleCount;
  uniform float u_orbSize;
  uniform float u_glow;
  uniform float u_contrast;
  uniform float u_distanceFade;
  uniform float u_bloom;
  uniform float u_ringIntensity;
  uniform float u_opacity;
  uniform vec3 u_coreColor;
  uniform vec3 u_edgeColor;
  uniform vec3 u_rimColor;

  // An edge-on stream seen along two paths, above and below the shadow.
  // All distances are in horizon radii. The bend compresses the stream to
  // a filament near the axis, then releases it into a much broader plume.
  float stream(vec2 p, float path, float turn, float time, float pixel) {
    float x = p.x;
    float side = x * inversesqrt(1.0 + x*x);
    float upper = step(0.0, path);
    // A second, delayed image of the receding side appears at wide angles.
    float delay = pow(max(0.0, path * side), 6.0);
    float phase = turn - mix(0.16, 3.02, upper) + path * side - 0.42 * side * side - delay;
    float light = cos(phase);
    float envelope = smoothstep(-0.57, 0.065, light);
    if (envelope <= 0.0) return 0.0;

    float farSide = 0.5 - 0.5 * cos(turn - mix(-0.55, 2.5, upper));
    float arch = 1.065 + farSide * mix(0.96, 1.03, upper);
    float offset = 0.34 - 0.29 * smoothstep(0.25, 1.0, side) * (0.5 - 0.5 * cos(turn + 0.85));
    float span = 1.22 + 0.62 * farSide;
    float u = x / span;
    float bend = 1.0 / (1.0 + u*u * (0.74 + 0.33 * u*u));
    float axis = mix(offset, arch, bend);
    float y = -path * p.y - axis;
    float open = smoothstep(0.12, 2.28, abs(x));
    float width = mix(0.033, 0.39, open) * (0.89 + 0.16 * light);
    width *= 0.16 + 0.84 * envelope;
    if (abs(y) > width * 3.6 + 0.1) return 0.0;

    // Advect fine strands along the bent stream. Unequal speeds prevent the
    // same wisps from repeating each time the disk completes a revolution.
    float flow = path * x + time * 1.42;
    float surge = sin(2.6 * flow + 0.7 * sin(3.2 * x + time));
    float eddy = sin(4.8 * flow + 1.4 * surge - time * 0.76);
    float flare = pow(0.5 + 0.5 * cos(u_particleCount * (side + path * turn) + surge), 3.0);
    y += width * (0.026 * surge + 0.005 * eddy);
    width *= 1.0 + 0.010 * eddy + 0.15 * (1.0 - open) * flare;
    float d = y / max(width, pixel);
    float lane = sin(10.0 * d + 1.8 * surge + eddy);
    float wisp = sin(22.0 * d - 1.25 * eddy + 1.4 * flow);
    float smoke = 0.55 * lane + 0.25 * wisp + 0.2 * eddy;
    float density = max(0.0, abs(d) - 0.008 * smoke);
    float softness = max(0.12, pixel / width);
    float hot = 1.0 - smoothstep(0.88 - softness, 0.88 + softness, density);
    float haloDistance = abs(y) / (width + 0.045 * envelope);
    float halo = exp(-haloDistance * haloDistance * u_distanceFade * 2.3);
    float beam = 0.44 * hot + 0.75 * halo * u_bloom / 1.2;
    float streaks = 0.93 + 0.078 * smoke + u_glow * flare * (1.0 - 0.8 * open);
    return beam * streaks * envelope * (0.94 + 0.06 * light);
  }

  float emission(vec2 p, float turn, float time, float pixel) {
    float above = stream(p, 1.0, turn, time, pixel);
    float below = stream(p, -1.0, turn, time, pixel);
    return max(above, below) + 0.16 * min(above, below);
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution;
    uv.y = 1.0 - uv.y;
    float pixel = (600.0 / 133.0) * (u_zoom / 1.8) / min(u_resolution.x, u_resolution.y);
    vec2 p = (uv - u_center) * u_resolution * pixel;
    float radius = length(p);
    float horizon = 1.0 - 0.12 * u_pull;
    float distanceToRim = radius - horizon;
    if (distanceToRim < -0.065) {
      gl_FragColor = vec4(0.0);
      return;
    }

    float intro = 1.0 - u_intro;
    float time = u_time - 0.85 * intro * intro * intro;
    float turn = time * (6.2831853 / 6.0);
    float orbit = (u_orbSize / 0.75) * (1.0 - 0.25 * u_pull + 0.1 * intro);
    float flux = emission(p / orbit, turn, time, pixel / orbit);
    flux *= smoothstep(-pixel, pixel, distanceToRim);

    // The hot core has a narrow color transition. Keep the diffuse orange
    // scatter outside it so the silhouette stays clean on high-DPI screens.
    float heat = clamp(flux * u_contrast / 3.5, 0.0, 1.09);
    float intensity = smoothstep(0.012, 0.08, heat) * (heat - 0.44 * max(heat - 0.88, 0.0));
    vec3 tint = mix(u_edgeColor, u_coreColor, smoothstep(0.45, 0.93, heat));

    // Sample the disk just outside the shadow along the same ray. Only the
    // section next to a passing stream picks up a bright white reflection.
    float rim = 0.0;
    if (abs(distanceToRim) < 0.065) {
      vec2 ray = p / radius;
      float reflected = emission(ray * (horizon + 0.09) / orbit, turn, time, pixel / orbit);
      float d = distanceToRim / max(0.0035, pixel * 0.72);
      rim = exp(-d*d) * (0.145 + 1.22 * reflected);
      rim += 0.21 * reflected * exp(-abs(distanceToRim) * 65.0);
      rim = clamp(rim * u_ringIntensity, 0.0, 1.0);
    }
    float alpha = mix(intensity, 1.0, rim);
    vec3 color = mix(tint * intensity, u_rimColor, rim);
    gl_FragColor = vec4(color, alpha) * (u_opacity * u_intro);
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

export default function BlackHoleBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const layer = canvas?.parentElement;
    const hero = layer?.parentElement;
    const gl = canvas?.getContext("webgl", { antialias: false, depth: false, premultipliedAlpha: true });
    if (!canvas || !layer || !hero || !gl) return;

    const program = createProgram(gl);
    if (!program) return;
    const triangle = gl.createBuffer();
    if (!triangle) {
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
    const time = gl.getUniformLocation(program, "u_time");
    const intro = gl.getUniformLocation(program, "u_intro");
    const shaderSettings = {
      zoom: ember.zoom,
      particleCount: ember.particleCount,
      orbSize: ember.orbSize,
      glow: ember.glow,
      contrast: ember.contrast,
      distanceFade: ember.distanceFade,
      bloom: ember.bloom,
      ringIntensity: ember.ringIntensity,
      opacity: ember.opacity,
    };
    for (const [name, value] of Object.entries(shaderSettings)) {
      gl.uniform1f(gl.getUniformLocation(program, `u_${name}`), value);
    }
    const colors = {
      coreColor: rendererColor("--hero-highlight", "#ffe7c2"),
      edgeColor: rendererColor("--hero-edge", "#ff7a27"),
      rimColor: rendererColor("--hero-rim", "#ffffff"),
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
    let hovering = false;
    let hoverSpeed = 0;
    let clickTime = -Infinity;

    function schedule() {
      if (!frame && visible && !document.hidden && !lost) frame = requestAnimationFrame(draw);
    }

    const draw = (timestamp: number) => {
      frame = 0;
      if (!visible || document.hidden || lost) return;
      if (dirty) {
        const { clientWidth: width, clientHeight: height } = layer;
        if (!width || !height) return;
        const budget = width < 640 ? mobilePixelBudget : desktopPixelBudget;
        const scale = Math.min(window.devicePixelRatio || 1, ember.dpr, Math.sqrt(budget / (width * height)));
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(resolution, canvas.width, canvas.height);
        gl.uniform2f(center, 0.5, narrow.matches ? 0.28 : 0.5);
      }

      if (dirty || !previous || timestamp - previous >= 32) {
        const still = motion.matches || ember.paused;
        if (previous && !still) {
          const seconds = Math.min(0.1, (timestamp - previous) / 1000);
          visibleTime += seconds;
          const targetSpeed = hovering ? 0.28 * ember.cursorIntensity : 0;
          hoverSpeed += (targetSpeed - hoverSpeed) * (1 - Math.exp(-seconds * 6));
          elapsed += seconds * ember.speed * (1 + hoverSpeed);
        }
        previous = timestamp;
        gl.uniform1f(time, still ? 0 : elapsed);
        gl.uniform1f(intro, still || !ember.intro ? 1 : Math.min(1, visibleTime / 0.72));
        const age = still ? 1 : Math.min(1, (visibleTime - clickTime) / 1.15);
        const pull = 2.1 * Math.sin(age * 15) * Math.exp(-age * 9) * (1 - age) ** 2 * ember.cursorIntensity;
        gl.uniform1f(pullAmount, pull);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (layer.dataset.renderer !== "webgl") layer.dataset.renderer = "webgl";
        dirty = false;
      }
      if (!motion.matches && !ember.paused) schedule();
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
    window.addEventListener("resize", refresh, options);
    motion.addEventListener("change", () => {
      previous = 0;
      refresh();
    }, options);
    document.addEventListener("visibilitychange", activate, options);
    hero.addEventListener("pointerenter", event => {
      hovering = ember.cursorInteraction && event.pointerType === "mouse";
    }, options);
    hero.addEventListener("pointerleave", () => {
      hovering = false;
    }, options);
    hero.addEventListener("click", event => {
      if (!ember.cursorInteraction || ember.paused || motion.matches || !event.detail || !(event.target instanceof Element) ||
          event.target.closest("a, button, input, select, textarea, [role='button'], [contenteditable]")) return;
      clickTime = visibleTime;
      schedule();
    }, options);
    canvas.addEventListener("webglcontextlost", () => {
      lost = true;
      delete layer.dataset.renderer;
      activate();
    }, options);
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      events.abort();
      viewport.disconnect();
      size.disconnect();
      gl.deleteBuffer(triangle);
      gl.deleteProgram(program);
      delete layer.dataset.renderer;
    };
  }, []);

  return (
    <div className="hero-black-hole" data-black-hole aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
