import { useEffect, useRef } from "react";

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
  uniform vec3 u_edge;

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
    float outer = smoothstep(0.13, 0.79, sideways);
    float bend = direction * (0.264 - 0.044 * pull) * band(p.x, 0.43 - 0.08 * pull);
    float flow = p.y - bend;
    float spread = mix(0.012, 0.093, outer) * (0.43 + 0.57 * strength);
    float grain = smoke(vec2(p.x * 8.0 - drift, flow * 18.0 + p.x * 1.7));
    float beam = band(flow, spread) * (0.12 + 0.91 * outer);
    float haze = band(flow, spread * 2.1) * (0.10 + 0.17 * outer);
    float strand = band(flow - direction * (0.008 + 0.047 * outer), spread * 0.20);
    return strength * ((beam + haze) * (0.83 + grain * 0.28) + strand * 0.26);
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
    vec2 p = (uv - u_center - 0.018 * u_pointer) * aspect;
    float radius = length(p);
    float pull = u_pull;
    float horizon = 0.205 * (1.0 - 0.09 * pull);
    float drift = u_time * 1.18;
    float upper = smoothstep(-0.12, 0.14, -p.y);
    float outside = smoothstep(horizon - 0.003, horizon + 0.006, radius);
    float sideways = abs(p.x);
    float reach = aspect.x * 0.61;

    // Sample the same beat at later times as the light travels toward either edge.
    float side = smoothstep(-0.26, 0.26, p.x);
    float travel = smoothstep(horizon, reach, sideways);
    float clock = mod(u_time + side * 0.53 + 0.25, cycle);
    float phase = mod(clock - travel * 0.63, cycle);
    float level = ribbonLevel(phase);
    float upperBias = max(1.0 - smoothstep(2.45, 3.36, phase), smoothstep(4.70, 5.92, phase));
    float upperLight = stream(p, -1.0, level * mix(0.16, 1.0, upperBias), drift, pull);
    float lowerLight = stream(p, 1.0, level * mix(0.86, 0.29, upperBias), -drift - 1.9, pull);

    // The thinner ridge wraps the upper edge, with soft highlights carried along it.
    float angle = atan(p.y, p.x + 0.00001);
    vec2 orbit = vec2(cos(angle + drift * 0.48), sin(angle + drift * 0.48));
    float knots = smoothstep(0.50, 0.78, smoke(orbit * 4.2 + vec2(radius * 20.0, 1.5)));
    float crown = band(radius - (horizon + 0.047 + 0.018 * cos(angle * 3.0)), 0.018) *
      mix(1.0 - upper, upper, upperBias) * (0.13 + knots * 0.89);
    float ring = band(radius - horizon, 0.0018) * (0.055 + upper * 0.15);
    float ringGlow = band(radius - horizon, 0.009) * upper * 0.10;
    float wisps = curledWisp(p, mod(u_time + 0.24, cycle)) +
      curledWisp(-p, mod(u_time - 0.19, cycle)) * 0.76;
    float brightness = clamp((upperLight + lowerLight + crown + wisps) * outside + ring + ringGlow, 0.0, 1.0);
    float opacity = smoothstep(0.003, 1.0, brightness);
    vec3 whiteHot = mix(vec3(0.99, 0.99, 1.0), vec3(0.15, 0.14, 0.21), u_light);
    vec3 coolSmoke = mix(vec3(0.52, 0.55, 0.62), u_edge, 0.12 + u_light * 0.18);
    vec3 color = mix(coolSmoke, whiteHot, smoothstep(0.04, 0.78, brightness));
    float alpha = opacity * mix(0.98, 0.6, u_light);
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
    const edge = gl.getUniformLocation(program, "u_edge");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const events = new AbortController();
    const options = { signal: events.signal, passive: true };
    let visible = true;
    let lost = false;
    let dirty = true;
    let frame = 0;
    let previous = 0;
    let elapsed = 0;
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
        const scale = Math.min(1, Math.sqrt(470_000 / (width * height)));
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(resolution, canvas.width, canvas.height);
        gl.uniform2f(center, 0.5, width < 640 ? 0.28 : 0.5);
        const palette = getComputedStyle(layer).getPropertyValue("--primary").trim().match(/^#([0-9a-f]{6})$/i);
        const rgb = palette ? parseInt(palette[1], 16) : 0x9ab9ff;
        gl.uniform3f(edge, ((rgb >> 16) & 255) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255);
        gl.uniform1f(light, Number(document.documentElement.classList.contains("light")));
      }

      if (dirty || !previous || timestamp - previous >= 32) {
        if (previous && !motion.matches) elapsed += (timestamp - previous) / 1000;
        previous = timestamp;
        easedX = motion.matches ? 0 : easedX + (mouseX - easedX) * 0.12;
        easedY = motion.matches ? 0 : easedY + (mouseY - easedY) * 0.12;
        gl.uniform2f(pointer, easedX, easedY);
        gl.uniform1f(time, motion.matches ? 0 : elapsed);
        const age = motion.matches ? 1 : Math.min(1, (elapsed - clickTime) / 1.15);
        const pull = (1 - Math.exp(-age * 22)) * Math.max(0, 1 - age * 2.6) ** 2;
        gl.uniform1f(pullAmount, pull);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!layer.dataset.renderer) layer.dataset.renderer = "webgl";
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
    const theme = new MutationObserver(refresh);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    motion.addEventListener("change", refresh, options);
    document.addEventListener("visibilitychange", activate, options);
    hero.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse" || motion.matches) return;
      const rect = hero.getBoundingClientRect();
      mouseX = (event.clientX - rect.left) / rect.width - 0.5;
      mouseY = (event.clientY - rect.top) / rect.height - 0.5;
    }, options);
    hero.addEventListener("pointerleave", () => { mouseX = mouseY = 0; }, options);
    hero.addEventListener("click", event => {
      if (motion.matches || !event.detail || !(event.target instanceof Element) ||
          event.target.closest("a, button, input, select, textarea, [role='button'], [contenteditable]")) return;
      clickTime = elapsed;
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
    <div className="hero-black-hole" data-black-hole aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
