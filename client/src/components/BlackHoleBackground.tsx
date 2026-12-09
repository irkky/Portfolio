import { useEffect, useRef, type CSSProperties } from "react";

const classic = {
  backgroundColor: "#0a0a0a",
  tint: false,
  coreColor: 0xffffff,
  edgeColor: 0x5227ff,
  speed: 1,
  zoom: 1.8,
  particleCount: 13,
  orbSize: 0.75,
  glow: 0.08,
  contrast: 3,
  distanceFade: 0.35,
  mirrorSplits: 2,
  warp: true,
  colorShiftR: -6,
  colorShiftG: -6,
  colorShiftB: -6,
  colorSpeed: 0.20,
  bloom: 1,
  ringIntensity: 1,
  opacity: 1,
  cursorInteraction: true,
  cursorIntensity: 1,
  intro: true,
  paused: false,
  dpr: 2,
} as const;
const desktopPixelBudget = 960_000;
const mobilePixelBudget = 560_000;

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
  uniform vec2 u_pointer;
  uniform float u_pull;
  uniform float u_time;
  uniform float u_light;
  uniform float u_intro;
  uniform float u_zoom;
  uniform float u_particleCount;
  uniform float u_orbSize;
  uniform float u_glow;
  uniform float u_contrast;
  uniform float u_distanceFade;
  uniform float u_mirrorSplits;
  uniform float u_warp;
  uniform float u_colorSpeed;
  uniform float u_bloom;
  uniform float u_ringIntensity;
  uniform float u_opacity;
  uniform float u_tint;
  uniform vec3 u_coreColor;
  uniform vec3 u_edgeColor;
  uniform vec3 u_colorShift;

  float noise(vec2 point) {
    vec2 cell = floor(point);
    vec2 fraction = fract(point);
    vec2 weight = fraction * fraction * (3.0 - 2.0 * fraction);
    // Wrap each corner independently so neighboring cells share edge values.
    vec4 x = mod(cell.x + vec4(0.0, 1.0, 0.0, 1.0), 97.0);
    vec4 y = mod(cell.y + vec4(0.0, 0.0, 1.0, 1.0), 97.0);
    vec4 seeds = x + 57.0 * y;
    vec4 values = fract(sin(seeds) * 437.58);
    return mix(mix(values.x, values.y, weight.x), mix(values.z, values.w, weight.x), weight.y);
  }

  float smoke(vec2 field) {
    float broad = noise(field);
    return 0.55 * broad + 0.29 * noise(field * 2.03 + vec2(broad * 0.8, 3.2))
      + 0.16 * noise(field * 4.11 - 2.7);
  }

  float band(float distance, float width) {
    float x = distance / width;
    return exp(-x * x);
  }

  const float cycle = 6.45;

  float ribbonLevel(float phase) {
    float hold = 1.0 - smoothstep(2.27, 3.15, phase);
    float refill = smoothstep(3.76, 5.65, phase);
    return 0.07 + 0.93 * max(hold, refill);
  }

  float stream(vec2 p, float direction, float strength, float drift, float pull) {
    float sideways = abs(p.x);
    float outer = smoothstep(0.13, 0.44 + u_distanceFade, sideways);
    float side = smoothstep(-0.38, 0.38, p.x);

    // Trace the screen position back to a light sheet through an off-axis lens.
    vec2 lens = p - vec2(0.021 * sin(drift * 0.54), direction * 0.014);
    float lensAngle = atan(lens.y, lens.x + 0.00001);
    float segments = 0.98 + 0.02 * cos(lensAngle * u_mirrorSplits);
    float power = mix(0.042, 0.073, side) * (1.0 - pull * 0.31) * segments;
    vec2 source = p - lens * (u_warp * power) / (dot(lens, lens) + 0.027);
    float sheet = direction * mix(0.018, 0.066, 0.5 + 0.5 * sin(drift * 0.58 + side * 1.8))
      + 0.031 * source.x;
    float bendOffset = 0.075 * sin(drift * 0.43 + direction);
    float extraBend = direction * u_warp * 0.088 * band(p.x - bendOffset, 0.36);
    float flow = source.y - sheet - extraBend;
    float spread = mix(0.025, 0.085, outer) * (0.46 + 0.54 * strength) * sqrt(3.0 / u_contrast);

    // Keep the opposite image soft and let moving highlights expose parts of the bend.
    float primaryPath = smoothstep(-0.055, 0.105, direction * p.y);
    float grain = smoke(vec2(source.x * 10.0 - drift, flow * 19.0 + p.x * 2.0));
    float fineSmoke = noise(vec2(source.x * 32.0 - drift * 1.15, flow * 68.0 + p.x * 3.0)) - 0.5;
    float beam = band(flow, spread) * (0.13 + 0.94 * outer) * sqrt(u_contrast / 3.0);
    // A grazing view compresses one edge of the sheet into a narrow bright fold.
    float grazing = 0.5 + 0.5 * sin(drift * 0.82 + direction * 1.4 - source.x * 3.2);
    float fold = band(flow - direction * spread * (0.48 + 0.12 * grain),
      spread * mix(0.16, 0.38, outer)) * grazing * grazing;
    float haze = band(flow, spread * (1.45 + 0.9 * u_bloom)) * (0.10 + 0.17 * outer) * u_bloom;
    float nearLens = band(p.x - u_orbSize * 0.32 * sin(drift * 0.69 + direction), 0.105);
    float orbitAngle = atan(p.y, p.x + 0.00001);
    float particles = pow(0.5 + 0.5 * cos(orbitAngle * u_particleCount - drift * 1.45), 6.0);
    float glints = band(flow + direction * 0.006, spread * 0.36) * nearLens * primaryPath
      * (0.5 + 0.5 * particles) * (u_glow * 4.25);
    float pathStrength = mix(mix(0.10, 0.81, outer), 1.0, primaryPath);
    float openArc = mix(0.52, 1.0, smoothstep(0.07, 0.34, sideways));
    float beamDetail = 0.91 + grain * 0.15 + fineSmoke * 0.04;
    return strength * pathStrength * openArc * (beam * beamDetail + haze * (beamDetail + fineSmoke * 0.09)
      + fold * mix(0.85, 0.22, outer) + glints);
  }

  float curledWisp(vec2 p, float phase) {
    float age = clamp((phase - 2.73) / 1.02, 0.0, 1.0);
    float energy = smoothstep(0.0, 0.18, age) * (1.0 - smoothstep(0.38, 1.0, age));
    vec2 center = vec2(0.256 + age * 0.40, -0.17 - age * 0.17);
    vec2 arc = (p - center) * vec2(0.76, 1.0);
    float radius = length(arc);
    float angle = atan(arc.y, arc.x + 0.00001);
    float tip = pow(max(0.0, cos(angle - (2.05 - age * 2.85))), 6.0);
    float distance = radius - (0.055 + age * 0.095);
    return energy * tip * (band(distance, 0.007) * 0.94 + band(distance, 0.023) * 0.21);
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution;
    uv.y = 1.0 - uv.y;
    vec2 aspect = u_resolution / min(u_resolution.x, u_resolution.y);
    vec2 p = (uv - u_center - 0.018 * u_pointer) * aspect * (u_zoom / 1.8);
    float radius = length(p);
    float pull = u_pull;
    float horizon = 0.205 * (1.0 - 0.09 * pull);
    float drift = u_time * 1.18 + (1.0 - u_intro) * 0.42;
    float outside = smoothstep(horizon - 0.006, horizon + 0.028, radius);
    float sideways = abs(p.x);
    float reach = aspect.x * 0.61 * (u_zoom / 1.8);

    // Sample the same beat at later times as the light travels toward either edge.
    float side = smoothstep(-0.26, 0.26, p.x);
    float travel = smoothstep(horizon, reach, sideways);
    float clock = mod(u_time + side * 0.53 + 0.25, cycle);
    float phase = mod(clock - travel * 0.63, cycle);
    float level = ribbonLevel(phase);
    float upperBias = max(1.0 - smoothstep(2.45, 3.36, phase), smoothstep(4.70, 5.92, phase));
    float upperStrength = level * mix(0.16, 1.0, upperBias);
    // The lower image catches the returning light first, then recedes as the upper sheet fills.
    float returning = smoothstep(3.48, 4.23, phase) * (1.0 - smoothstep(4.55, 5.5, phase));
    float lowerStrength = max(level * mix(0.86, 0.29, upperBias), returning * 0.82);
    float upperLight = stream(p, -1.0, upperStrength, drift, pull);
    float lowerLight = stream(p, 1.0, lowerStrength, -drift - 1.9, pull);

    // Illuminate the central rim only where the nearby light sheets reach it.
    float rimDistance = radius - horizon;
    float reflection = 0.0;
    if (abs(rimDistance) < 0.024) {
      vec2 nearRim = p * ((horizon + 0.10) / radius);
      float nearbyLight = stream(nearRim, -1.0, upperStrength, drift, pull) +
        stream(nearRim, 1.0, lowerStrength, -drift - 1.9, pull);
      float highlight = sqrt(clamp(nearbyLight, 0.0, 1.0));
      float rimWidth = max(0.0014, 0.85 / min(u_resolution.x, u_resolution.y));
      reflection = (band(rimDistance, rimWidth) * (0.12 + 0.82 * highlight)
        + band(rimDistance, 0.006) * 0.16 * highlight) * u_ringIntensity;
    }

    float wisps = curledWisp(p, mod(u_time + 0.24, cycle)) +
      curledWisp(-p, mod(u_time - 0.19, cycle)) * 0.76;
    float exposure = (upperLight + lowerLight + wisps) * outside + reflection;
    // Roll off the highlights so the brightest ribbons retain their fine detail.
    float brightness = min(exposure, 0.70) + 0.30 * (1.0 - exp(-max(exposure - 0.70, 0.0) * 4.2));
    float opacity = smoothstep(0.003, 1.0, brightness);
    vec3 colorCycle = 0.94 + 0.06 * cos(u_time * u_colorSpeed + u_colorShift);
    vec3 smokeColor = mix(vec3(0.55, 0.57, 0.61) * colorCycle, u_edgeColor, u_tint);
    vec3 coreColor = mix(colorCycle, u_coreColor, u_tint);
    vec3 whiteHot = mix(coreColor, vec3(0.15, 0.14, 0.21), u_light);
    vec3 coolSmoke = mix(smokeColor, vec3(0.29, 0.33, 0.44), u_light);
    vec3 color = mix(coolSmoke, whiteHot, smoothstep(0.04, 0.78, brightness));
    // Dither the glow at sub-visible intensity to smooth dark gradient steps.
    float dither = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711, 0.00584)))) - 0.5;
    float alpha = (opacity + dither * opacity * (1.0 - opacity) * 0.012)
      * mix(1.0, 0.6, u_light) * u_opacity * u_intro;
    gl_FragColor = vec4(color * alpha, alpha);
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
    const pointer = gl.getUniformLocation(program, "u_pointer");
    const pullAmount = gl.getUniformLocation(program, "u_pull");
    const time = gl.getUniformLocation(program, "u_time");
    const light = gl.getUniformLocation(program, "u_light");
    const intro = gl.getUniformLocation(program, "u_intro");
    const shaderSettings = {
      zoom: classic.zoom,
      particleCount: classic.particleCount,
      orbSize: classic.orbSize,
      glow: classic.glow,
      contrast: classic.contrast,
      distanceFade: classic.distanceFade,
      mirrorSplits: classic.mirrorSplits,
      warp: Number(classic.warp),
      colorSpeed: classic.colorSpeed,
      bloom: classic.bloom,
      ringIntensity: classic.ringIntensity,
      opacity: classic.opacity,
      tint: Number(classic.tint),
    };
    for (const [name, value] of Object.entries(shaderSettings)) {
      gl.uniform1f(gl.getUniformLocation(program, `u_${name}`), value);
    }
    const colors = { coreColor: classic.coreColor, edgeColor: classic.edgeColor };
    for (const [name, rgb] of Object.entries(colors)) {
      gl.uniform3f(gl.getUniformLocation(program, `u_${name}`),
        ((rgb >> 16) & 255) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255);
    }
    gl.uniform3f(gl.getUniformLocation(program, "u_colorShift"), classic.colorShiftR, classic.colorShiftG, classic.colorShiftB);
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
    let mouseX = 0;
    let mouseY = 0;
    let easedX = 0;
    let easedY = 0;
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
        const scale = Math.min(window.devicePixelRatio || 1, classic.dpr, Math.sqrt(budget / (width * height)));
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(resolution, canvas.width, canvas.height);
        gl.uniform2f(center, 0.5, width < 640 ? 0.28 : 0.5);
        gl.uniform1f(light, Number(document.documentElement.classList.contains("light")));
      }

      if (dirty || !previous || timestamp - previous >= 32) {
        const still = motion.matches || classic.paused;
        if (previous && !still) {
          const seconds = (timestamp - previous) / 1000;
          visibleTime += seconds;
          const hoverSpeed = hovering ? 0.16 * classic.cursorIntensity : 0;
          elapsed += seconds * classic.speed * (1 + hoverSpeed);
        }
        previous = timestamp;
        easedX = still ? 0 : easedX + (mouseX - easedX) * 0.12;
        easedY = still ? 0 : easedY + (mouseY - easedY) * 0.12;
        gl.uniform2f(pointer, easedX * classic.cursorIntensity, easedY * classic.cursorIntensity);
        gl.uniform1f(time, motion.matches ? 0 : elapsed);
        gl.uniform1f(intro, still || !classic.intro ? 1 : Math.min(1, visibleTime / 0.72));
        const age = still ? 1 : Math.min(1, (visibleTime - clickTime) / 1.15);
        const pull = 2.1 * Math.sin(age * 15) * Math.exp(-age * 9) * (1 - age) ** 2 * classic.cursorIntensity;
        gl.uniform1f(pullAmount, pull);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!layer.dataset.renderer) layer.dataset.renderer = "webgl";
        dirty = false;
      }
      if (!motion.matches && !classic.paused) schedule();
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
    const theme = new MutationObserver(refresh);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    motion.addEventListener("change", () => {
      previous = 0;
      refresh();
    }, options);
    document.addEventListener("visibilitychange", activate, options);
    hero.addEventListener("pointermove", event => {
      if (!classic.cursorInteraction || classic.paused || event.pointerType !== "mouse" || motion.matches) return;
      hovering = true;
      const rect = hero.getBoundingClientRect();
      mouseX = (event.clientX - rect.left) / rect.width - 0.5;
      mouseY = (event.clientY - rect.top) / rect.height - 0.5;
    }, options);
    hero.addEventListener("pointerleave", () => {
      hovering = false;
      mouseX = mouseY = 0;
    }, options);
    hero.addEventListener("click", event => {
      if (!classic.cursorInteraction || classic.paused || motion.matches || !event.detail || !(event.target instanceof Element) ||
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
      theme.disconnect();
      gl.deleteBuffer(triangle);
      gl.deleteProgram(program);
      delete layer.dataset.renderer;
    };
  }, []);

  return (
    <div className="hero-black-hole" data-black-hole aria-hidden="true"
      style={{ "--black-hole-background": classic.backgroundColor } as CSSProperties}>
      <canvas ref={canvasRef} />
    </div>
  );
}
