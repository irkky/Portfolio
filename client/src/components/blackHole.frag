#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform sampler2D u_lens;
uniform sampler2D u_noise;
uniform vec2 u_lensSize;
uniform vec2 u_resolution;
uniform vec2 u_center;
uniform vec2 u_pointer;
uniform float u_scroll;
uniform float u_time;
uniform float u_intro;
uniform float u_pull;
uniform float u_pulse;
uniform float u_detail;

uniform vec3 u_space;
uniform vec3 u_outer;
uniform vec3 u_edge;
uniform vec3 u_gas;
uniform vec3 u_core;
uniform vec3 u_rim;

const float PI = 3.14159265;
const float TAU = 6.28318531;

float square(float v) { return v*v; }

// Map a ray to its two intersections with the inclined disk. The second
// ray reaches the opposite side after another half orbit around the hole.
vec2 crossings(float impact, float angle) {
  vec2 uv = vec2(sqrt(max(impact - 1.0, 0.0) / 6.0), angle / PI);
  vec4 packedRadii = texture2D(u_lens, (uv * (u_lensSize - 1.0) + 0.5) / u_lensSize);
  return packedRadii.rb + packedRadii.ga / 255.0;
}

float stars(vec2 p, float pixel) {
  vec2 grid = p * 3.6;
  vec2 cell = floor(grid);
  vec3 random = texture2D(u_noise, (cell + 0.5) / vec2(32.0, 256.0), -12.0).rgb;
  vec2 delta = fract(grid) - (0.1 + 0.8 * random.xy);
  float width = max(0.010, 3.6 * pixel) * (0.65 + 0.64 * random.z);
  float d2 = dot(delta, delta) / (width * width);
  return smoothstep(0.55, 1.0, random.z) * (0.34 * exp(-d2) + 0.052 * exp(-0.15*d2));
}

// A tileable random field stretched along orbital streamlines. Finer
// octaves fade through mipmaps as the far side is compressed by lensing.
float filaments(float radial, float angle, float time) {
  vec2 uv = vec2(angle, radial * (9.0 / 256.0));
  vec3 flow = texture2D(u_noise, uv * vec2(1.0, 1.05)).rgb - 0.5;
  uv.y += (flow.x * 0.43 + flow.z * 0.34) / 256.0;
  vec3 curls = texture2D(u_noise, uv * vec2(3.0, 3.3) + time * 0.0005).rgb - 0.5;
  uv.y += 0.12 * curls.y / 256.0;
  float bands = texture2D(u_noise, uv * vec2(2.0, 8.0)).r - 0.5;
  float fine = 0.0;
  if (u_detail > 0.5) {
    fine = texture2D(u_noise, uv * vec2(5.0, 23.0)).g - 0.5;
  }
  return flow.y * 0.75 + curls.r * 0.82 + bands * 0.82 + fine * 0.45;
}

float plasma(float inverseRadius, float azimuth, float time, float beam) {
  if (inverseRadius < 0.039 || inverseRadius > 0.4) return 0.0;
  float r = 1.0 / inverseRadius;
  float radial = log(r / 3.0);
  // Keplerian differential rotation. Crossfade overlapping time windows
  // so the inner edge can rotate faster without winding up indefinitely.
  float speed = 0.115 * pow(3.0 * inverseRadius, 1.5);
  float age = mod(time, 8.0);
  float offset = mod(time + 4.0, 8.0);
  float spiral = azimuth / TAU + 0.62 * radial;
  float a = filaments(radial, spiral + speed * (age - 4.0), time);
  float b = filaments(radial + 2.35, spiral + speed * (offset - 4.0), time);
  float density = mix(b, a, 0.5 - 0.5 * cos(age * TAU / 8.0));
  // Broader hot regions drift among the filaments.
  density += 0.19 * cos(3.0 * azimuth + 1.6 * time - 6.0 * radial)
    + 0.12 * sin(5.0 * azimuth + 0.93 * time - 9.0 * radial);
  float inner = smoothstep(2.55, 3.18, r);
  float falloff = pow(3.0 / r, 1.06) * (1.0 - smoothstep(11.0, 21.0, r));
  float doppler = pow(1.0 - 0.235 * beam * sqrt(3.0 / r), -2.4);
  return inner * falloff * doppler * exp(0.90 * density);
}

vec3 temperature(float power) {
  vec3 color = mix(u_outer, u_edge, smoothstep(0.03, 0.44, power));
  color = mix(color, u_gas, smoothstep(0.35, 0.83, power));
  color = mix(color, u_core, smoothstep(0.63, 1.32, power));
  return mix(color, u_rim, smoothstep(1.2, 2.2, power)) * (1.0 - exp(-power * 2.1));
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  uv.y = 1.0 - uv.y;
  float reveal = smoothstep(0.0, 1.0, u_intro);
  float scale = (0.83 + 0.17 * reveal) * (1.0 - 0.105 * u_pull + 0.032 * u_scroll);
  float pixel = 1.0 / (0.2217 * min(u_resolution.x, u_resolution.y) * scale);
  vec2 p = (uv - u_center) * u_resolution * pixel;
  p.y += 0.095 * u_scroll;
  float r = length(p);
  float edge = r - 1.0;
  if (edge < -0.045) {
    gl_FragColor = vec4(u_space * (1.0 - reveal), 1.0);
    return;
  }

  vec2 ray = p / r;
  float time = u_time - 1.7 * square(1.0 - reveal);
  float tilt = 0.092 + 0.012 * u_pointer.y + 0.025 * u_scroll;
  // A small, eased perturbation of the viewing direction leaves the
  // central shadow circular even during mouse motion and click impulses.
  vec2 disk = p + vec2(-p.y, p.x) * (0.045 + 0.026 * u_pointer.x);
  disk += u_pointer * 0.052 / (1.0 + r);
  float psi = atan(tilt * length(disk), disk.y * sqrt(1.0 - tilt*tilt));
  // Put the angle wrap between pixel quads. Otherwise the discontinuity
  // across +/- pi forces the coarsest noise mip along a visible seam.
  float boundary = 2.0 * floor(u_resolution.x * 0.25);
  float azimuth = gl_FragCoord.x < boundary
    ? atan(disk.y, -disk.x * tilt) - 0.5 * PI
    : atan(-disk.y, disk.x * tilt) + 0.5 * PI;
  float impact = r + u_pull * 0.15 * smoothstep(0.0, 0.65, edge);
  // A click launches a short-lived radial distortion through the disk.
  float pulse = 0.0;
  if (u_pulse < 1.0) {
    float front = (edge - 5.0 * u_pulse) / 0.45;
    pulse = 0.18 * sin(PI * u_pulse) * exp(-front * front);
    impact += pulse;
  }
  vec2 radii = crossings(impact, psi);
  float primary = plasma(radii.x, azimuth, time, ray.x);
  float secondary = plasma(radii.y, azimuth + PI, time - 0.38, ray.x);
  float vertical = abs(disk.y);
  float polarFade = 1.0 - smoothstep(1.31, 2.03, vertical);
  float direct = primary * smoothstep(1.05, 1.29, r);
  float power = (direct + 0.47 * secondary) * polarFade;

  // Compress the sky into arcs, with a faint inverted image near the rim.
  vec2 sky = p * (1.0 - 1.75 / (r*r)) + ray * pulse + u_pointer * 0.026;
  sky.y -= u_scroll * 0.075;
  float starlight = stars(sky, pixel) * smoothstep(0.08, 0.52, edge);
  vec3 color = u_space + vec3(0.91, 0.94, 1.0) * starlight * exp(-6.0*power);
  float growth = smoothstep(0.0, 0.38, 1.45 * reveal - 0.16 * min(6.0, r) + 0.17);
  float glare = exp(-abs(disk.y) * 2.6) * smoothstep(0.94, 2.2, r);
  float corona = exp(-abs(edge) * 4.2);
  color += growth * (temperature(power * 1.03) + u_outer * (glare * 0.22 + corona * 0.14));
  color *= smoothstep(-pixel, pixel, edge);

  // Critical curve and a fainter, more tightly focused returning image.
  float illumination = (0.68 + 0.31 * ray.x) * (0.88 + 0.12 * sin(4.0*ray.x + time));
  float ring = exp(-square(edge / max(0.004, pixel * 0.84)));
  float echo = exp(-square((edge - 0.019) / max(0.002, pixel * 0.62)));
  color += illumination * (u_rim * (ring + 0.26 * echo) + u_edge * 0.31 * exp(-abs(edge)*32.0));
  gl_FragColor = vec4(mix(u_space, color, reveal), 1.0);
}
