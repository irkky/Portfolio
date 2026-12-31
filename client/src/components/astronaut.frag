precision highp float;

varying vec3 vNormal;
varying vec4 vFinish;
uniform vec3 uLight;
uniform vec3 uHot;
uniform float uOrbit;
uniform float uFlash;
uniform float uSignal;
uniform vec3 uCherry;
uniform vec2 uGlint;

// A small curved reflection of the two lensed arcs and the bright disk.
// The disk clock also drives the glints, including during hover acceleration.
vec3 visor(vec3 n) {
  vec3 ray = reflect(vec3(0.0, 0.0, -1.0), n);
  vec2 p = ray.xy - vec2(.35, -.20);
  p.y += .16 * p.x;
  float radius = length(p);
  float band = abs(abs(p.y) - (.045 + .22 * exp(-12.0 * p.x * p.x)));
  float image = exp(-16.0 * band) + .54 * exp(-42.0 * abs(radius - .22));
  float flicker = .91 + .09 * sin(2.0 * uOrbit + 6.0 * p.x);
  vec3 gold = vec3(.91, .48, .092);
  vec3 color = vec3(.06, .031, .017) + gold * (.13 + .61 * pow(abs(ray.y), 3.0));
  color += (gold + .22 * uHot) * image * flicker * (1.08 + uFlash);
  vec2 glint = n.xy - mix(vec2(.71, .49), vec2(.21, .23), uGlint.x);
  color += uHot * uGlint.y * .78 * exp(-dot(glint, glint) * 95.0);
  vec2 cuff = n.xy - vec2(.22, -.48);
  color += uCherry * .64 * uSignal * exp(-dot(cuff, cuff) * 26.0);
  color += vec3(.79, .85, 1.0) * pow(max(0.0, dot(n, normalize(vec3(-.46,.65,.65)))), 32.0);
  return color + uLight * .52 * pow(1.0 - clamp(n.z, 0.0, 1.0), 2.0);
}

void main() {
  vec3 n = normalize(vNormal);
  vec3 color;
  if (vFinish.a > 1.5 && vFinish.a < 2.5) {
    color = visor(n);
  } else {
    vec3 disk = normalize(vec3(.96, -.46, .12));
    vec3 fill = normalize(vec3(-.52, .86, .45));
    float edge = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.0);
    float light = max(0.0, dot(n, disk));
    float cool = max(0.0, dot(n, fill));
    vec3 shade = vec3(.23, .237, .27) + vec3(.75, .82, .97) * cool;
    shade += uLight * light * (1.04 + .43 * edge + .50 * uFlash);
    color = vFinish.rgb * shade;
    color += uHot * edge * light * .43;
    color += vec3(.13,.18,.25) * edge * cool;
    if (vFinish.a > .5) {
      color += uHot * pow(max(dot(n, normalize(disk + vec3(0,0,1))), 0.0), 22.0) * .56;
    }
    if (vFinish.a > 2.5) {
      vec3 display = uCherry * 1.25 + vec3(.26, .34, .31) * pow(uSignal, 4.0);
      color = mix(color, display, smoothstep(.0, .45, uSignal));
    } else if (vFinish.a < -.5) {
      color += uCherry * uSignal * .42 * max(0.0, dot(n, vec3(-.65, -.72, .23)));
    }
  }
  gl_FragColor = vec4(color, 1.0);
}
