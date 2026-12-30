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
uniform vec2 u_camera; // pullback, fade into the page
uniform float u_time;
uniform float u_skyTime;
uniform float u_pixelRatio;
uniform vec3 u_meteor; // progress, path variation, lower edge of clear sky
uniform float u_intro;
uniform float u_pull;
uniform float u_pulse;
uniform float u_detail;

uniform vec3 u_background;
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

vec3 stars(vec2 grid, float width, float brightness) {
  vec2 cell = floor(grid);
  // Skew the tile lookup so the same group never repeats across a wide sky.
  vec2 key = cell + vec2(5.0 * cell.y, 7.0 * cell.x);
  vec4 seed = texture2D(u_noise, (key + 0.5) / vec2(32.0, 256.0), -12.0);
  if (seed.z < 0.69) return vec3(0.0);
  vec2 delta = fract(grid) - (0.14 + 0.72 * seed.xy);
  width *= 0.78 + 0.34 * seed.w;
  float d2 = dot(delta, delta) / (width * width);
  float light = smoothstep(0.69, 1.0, seed.z) * brightness;
  if (seed.z > 0.965) {
    light *= 0.93 + 0.07 * sin(u_skyTime * (0.65 + seed.w) + TAU * seed.x);
  }
  vec3 tint = mix(vec3(0.77, 0.86, 1.0), u_core, seed.w);
  return tint * light * (exp(-d2) + 0.12 * exp(-0.12 * d2));
}

vec3 dust(vec2 sky) {
  // Stretch the noise along wisps, then bend their edges with a slower field.
  vec2 uv = vec2(sky.x + 0.32 * sky.y, sky.y - 0.32 * sky.x);
  uv += vec2(0.003, -0.001) * u_skyTime;
  vec2 texel = 1.0 / vec2(32.0, 256.0);
  vec3 cloud = texture2D(u_noise, uv * vec2(0.9, 1.8) * texel).rgb;
  uv += (cloud.xy - 0.5) * 0.52;
  float density = 0.55 * cloud.z + 0.45 * texture2D(u_noise, uv * vec2(3.1, 8.0) * texel).g;
  if (u_detail > 0.5) {
    density += 0.19 * (texture2D(u_noise, uv * vec2(13.0, 29.0) * texel).r - 0.5);
  }
  vec3 haze = mix(vec3(0.75, 0.79, 0.85), u_gas, cloud.x);
  return haze * (0.052 * smoothstep(0.36, 0.94, density));
}

vec3 shootingStar(vec2 uv) {
  float t = u_meteor.x;
  if (t <= 0.0 || uv.x < 0.68 || uv.y > 0.21) return vec3(0.0);
  float variation = u_meteor.y;
  vec2 start = vec2(0.94 - 0.055 * variation, 0.024);
  vec2 end = vec2(0.73 + 0.05 * variation, u_meteor.z * (0.76 + 0.24 * variation));
  // Work in CSS pixels to keep the head circular and the trail hairline at any DPR.
  vec2 travel = (end - start) * u_resolution / u_pixelRatio;
  vec2 offset = (uv - mix(start, end, t)) * u_resolution / u_pixelRatio;
  float distancePx = length(travel);
  vec2 dir = travel / distancePx;
  float behind = -dot(offset, dir);
  float across = dot(offset, vec2(-dir.y, dir.x));
  float tail = clamp(behind / (distancePx * min(t, 0.46)), 0.0, 1.0);
  float streak = square(1.0 - tail) * exp(-square(across / (0.85 - 0.48 * tail)))
    * smoothstep(-1.0, 0.0, behind);
  float head = exp(-dot(offset, offset) * 0.58) + 0.14 * exp(-dot(offset, offset) * 0.055);
  float fade = smoothstep(0.0, 0.2, t) * (1.0 - smoothstep(0.62, 1.0, t));
  return fade * (u_rim * head * 0.72 + u_core * streak * 0.52);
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
  if (u_camera.y >= 1.0) {
    gl_FragColor = vec4(u_background, 1.0);
    return;
  }
  vec2 uv = gl_FragCoord.xy / u_resolution;
  uv.y = 1.0 - uv.y;
  float reveal = smoothstep(0.0, 1.0, u_intro);
  float retreat = mix(0.15, 0.24, u_detail) * u_camera.x;
  float scale = (0.83 + 0.17 * reveal) * (1.0 - 0.105 * u_pull) * (1.0 - retreat);
  float pixel = 1.0 / (0.2217 * min(u_resolution.x, u_resolution.y) * scale);
  vec2 p = (uv - u_center) * u_resolution * pixel;
  // Let the disk fall back slightly as the page carries the hero upward.
  p.y -= 0.42 * u_camera.x;
  float r = length(p);
  float edge = r - 1.0;
  if (edge < -0.045) {
    gl_FragColor = vec4(mix(u_space * (1.0 - reveal), u_background, u_camera.y), 1.0);
    return;
  }

  vec2 ray = p / r;
  float time = u_time - 1.7 * square(1.0 - reveal);
  float tilt = 0.092 + 0.012 * u_pointer.y + 0.025 * u_camera.x;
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
  vec2 sky = p * (1.0 - 1.75 / (r*r)) + ray * pulse;
  // Distant layers follow less of the camera move. Scale the point widths
  // with their coordinates to keep individual stars sharp throughout.
  float midScale = 1.0 - 0.48 * retreat;
  float farScale = 1.0 - 0.84 * retreat;
  float point = pixel * max(1.0, 0.78 * u_pixelRatio);
  vec3 light = stars((sky + u_pointer * 0.035) * 2.4, point * 2.4 * 1.25, 0.71);
  light += stars((sky * midScale + u_pointer * 0.018) * 4.8 + 13.0, point * midScale * 4.8 * 0.88, 0.39);
  if (u_detail > 0.5) {
    light += stars((sky * farScale + u_pointer * 0.006) * 8.6 - 31.0, point * farScale * 8.6 * 0.72, 0.22);
  }
  light += dust(sky * midScale + u_pointer * 0.012) * smoothstep(1.45, 2.65, r);
  // Quiet the sky behind the centered copy, especially below the disk on phones.
  vec2 margin = abs(uv - 0.5);
  float clearSky = smoothstep(0.28, 0.46, max(margin.x, margin.y));
  light *= mix(0.15, 1.0, clearSky);
  light += shootingStar(uv) * (1.0 - u_camera.x);
  vec3 color = u_space + light * smoothstep(0.08, 0.52, edge) * exp(-6.0*power);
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
  // Blend the lower edge into Profile as soon as it comes into view.
  float boundaryFade = smoothstep(0.0, 0.08, u_camera.x) * smoothstep(0.86, 1.0, uv.y);
  float fade = mix(u_camera.y, 1.0, boundaryFade);
  vec3 scene = min(mix(u_space, color, reveal), vec3(1.0));
  gl_FragColor = vec4(mix(scene, u_background, fade), 1.0);
}
