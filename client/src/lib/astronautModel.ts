import { Camera, Color, Geometry, Mesh, Program, Renderer, Transform, type OGLRenderingContext } from "ogl";
import fragment from "@/components/astronaut.frag?raw";
import { rendererColor } from "./rendererColor";
import type { AstronautPose } from "./astronautBehavior";

const vertex = `
  attribute vec3 position, normal;
  attribute vec4 finish;
  uniform mat4 modelViewMatrix, projectionMatrix;
  uniform mat3 normalMatrix;
  varying vec3 vNormal;
  varying vec4 vFinish;
  void main() {
    vNormal = normalMatrix * normal;
    vFinish = finish;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

type XYZ = [number, number, number];
const suit = new Color("#e4e4df");
const seam = new Color("#aaaead");
const shell = new Color("#f6f6f2");
const metal = new Color("#737982");
const gasket = new Color("#242731");
const glass = new Color("#c2903d");
const signedPow = (n: number, exponent: number) => Math.sign(n) * Math.abs(n) ** exponent;

// One indexed mesh per moving joint. Rounded pressure shells, hardware and
// bellows share the same superellipsoid surface with different exponents.
class SuitPart {
  private positions: number[] = [];
  private normals: number[] = [];
  private finishes: number[] = [];
  private indices: number[] = [];

  constructor(private compact: boolean) {}

  add([x,y,z]: XYZ, [rx,ry,rz]: XYZ, color: Color, round = 1, folds = 0,
    material = color === glass ? 2 : color === metal || color === gasket ? 1 : 0) {
    const detail = color === glass || rx > 0.17;
    const sides = (detail ? 32 : 16) * (this.compact ? 0.75 : 1);
    const rows = folds ? (this.compact ? 20 : 32) : sides / 2;
    const start = this.positions.length / 3;
    for (let j = 0; j <= rows; j++) {
      const lat = Math.PI * (j / rows - 0.5);
      const height = signedPow(Math.sin(lat), round);
      const radius = Math.cos(lat) ** round;
      for (let i = 0; i < sides; i++) {
        const lon = 2 * Math.PI * i / sides;
        const c = Math.cos(lon), s = Math.sin(lon);
        // Asymmetric seams and folds run around the padded sleeves and legs.
        const phase = folds * lat + 0.9 * Math.sin(lon * 2 + lat * 3) + s;
        const crease = folds ? Math.sin(phase) * radius : 0;
        const bulge = radius * (1 + 0.055 * crease);
        this.positions.push(x + rx * bulge * signedPow(c, round), y + ry * height,
          z + rz * bulge * signedPow(s, round));
        const slope = folds ? 0.44 * Math.cos(phase) * radius : 0;
        const rad = Math.cos(lat) ** (2 - round);
        this.normals.push(rad * signedPow(c, 2 - round) / rx,
          (signedPow(Math.sin(lat), 2 - round) - slope) / ry,
          rad * signedPow(s, 2 - round) / rz);
        const shade = 1 + 0.12 * Math.min(0, crease);
        this.finishes.push(color.r * shade, color.g * shade, color.b * shade, material);
        if (j === rows) continue;
        const a = start + j * sides + i;
        const b = start + j * sides + (i + 1) % sides;
        this.indices.push(a, a + sides, b, b, a + sides, b + sides);
      }
    }
  }

  mesh(gl: OGLRenderingContext, program: Program) {
    const geometry = new Geometry(gl, {
      position: { size: 3, data: new Float32Array(this.positions) },
      normal: { size: 3, data: new Float32Array(this.normals) },
      finish: { size: 4, data: new Float32Array(this.finishes) },
      index: { data: new Uint16Array(this.indices) },
    });
    return new Mesh(gl, { geometry, program });
  }
}

export function createAstronaut(canvas: HTMLCanvasElement, compact: boolean) {
  const renderer = new Renderer({
    canvas, alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power",
  });
  const gl = renderer.gl;
  gl.clearColor(0, 0, 0, 0);
  // Leave room below the pelvis for the extended boot at maximum roll.
  const camera = new Camera(gl, { left: -1.24, right: 1.24, top: 1.15, bottom: -1.33 });
  camera.position.z = 5;
  const scene = new Transform();
  const red = new Color(rendererColor("--primary", "#c8102e"));
  const uniforms = {
    uLight: { value: new Color(rendererColor("--hero-gas", "#ffb866")) },
    uHot: { value: new Color(rendererColor("--hero-highlight", "#ffe7c2")) },
    uOrbit: { value: 0 },
    uFlash: { value: 0 },
    uSignal: { value: 0 },
    uCherry: { value: red },
    uGlint: { value: new Float32Array(2) },
  };
  const program = new Program(gl, { vertex, fragment, uniforms });
  if (!gl.getProgramParameter(program.program, gl.LINK_STATUS)) {
    program.remove();
    throw new Error("Unable to link astronaut material");
  }
  const meshes: Mesh[] = [];
  function joint(parent: Transform, origin: XYZ, build: (shape: SuitPart) => void) {
    const part = new SuitPart(compact);
    build(part);
    const mesh = part.mesh(gl, program);
    mesh.position.set(...origin);
    mesh.setParent(parent);
    meshes.push(mesh);
    return mesh;
  }

  const body = joint(scene, [0, 0, 0], part => {
    // Life support pack, insulated suit, shoulder yoke and locking collar.
    part.add([0, .20, -.225], [.285, .365, .146], seam, .25);
    part.add([0, .22, -.255], [.294, .302, .143], suit, .22);
    part.add([0, .29, -.40], [.226, .19, .013], metal, .22);
    for (const side of [-1, 1]) {
      part.add([.29 * side, .34, -.23], [.016, .115, .082], metal, .25);
      part.add([.30 * side, .38, -.23], [.012, .03, .08], red, .2);
      part.add([.24 * side, .526, -.25], [.026, .07, .057], shell, .4);
    }
    part.add([0, .102, 0], [.26, .344, .189], suit, .68, 13);
    part.add([0, .314, .005], [.31, .17, .205], shell, .6);
    part.add([0, .47, 0], [.218, .043, .207], gasket, .55);
    part.add([0, .494, 0], [.23, .023, .22], metal, .43);
    part.add([0, -.053, 0], [.275, .049, .202], seam, .46);
    // Raised chest controls, indicator strip and umbilical sockets.
    part.add([0, .239, .207], [.18, .122, .046], seam, .24);
    part.add([0, .25, .243], [.166, .105, .036], shell, .28);
    part.add([-.042, .276, .278], [.091, .036, .008], gasket, .21);
    part.add([.098, .276, .278], [.032, .027, .01], red, .28);
    for (let i = -2; i <= 2; i++) part.add([i * .052, .20, .277], [.015, .016, .016], metal);
    for (const side of [-1, 1]) {
      part.add([side * .116, .047, .179], [.049, .05, .034], gasket);
      part.add([side * .116, .047, .204], [.032, .034, .021], metal);
      part.add([side * .116, .047, .221], [.023, .023, .011], side === 1 ? red : shell);
    }
  });
  const helmet = joint(body, [0, .687, .018], part => {
    part.add([0, 0, 0], [.257, .25, .243], shell, .87);
    part.add([0, .004, .093], [.242, .215, .185], metal, .80);
    part.add([0, .004, .111], [.232, .208, .177], gasket, .80);
    part.add([0, .003, .128], [.219, .188, .174], glass, .88);
    for (const side of [-1, 1]) {
      part.add([side * .246, .019, .014], [.035, .093, .09], seam, .65);
      part.add([side * .266, .015, .014], [.022, .064, .064], shell, .58);
      part.add([side * .171, .169, .089], [.048, .038, .07], shell, .36);
    }
  });

  const limbs = [-1, 1].map(side => {
    const arm = joint(body, [side * .305, .354, 0], part => {
      part.add([0, 0, 0], [.131, .122, .138], seam);
      part.add([0, -.141, 0], [.115, .205, .119], suit, .72, 12);
      part.add([0, -.124, 0], [.119, .033, .124], red, .47);
      part.add([0, -.30, 0], [.10, .055, .102], seam, .67);
    });
    const elbow = joint(arm, [0, -.321, 0], part => {
      part.add([0, -.122, 0], [.105, .19, .11], suit, .76, 14);
      part.add([0, -.25, 0], [.099, .041, .10], metal, .45);
      part.add([0, -.278, 0], [.091, .02, .094], gasket, .45);
      if (side < 0) {
        // Cuff display on the outside of the left forearm.
        part.add([-.092, -.192, .018], [.032, .061, .071], gasket, .35);
        part.add([-.123, -.192, .018], [.006, .045, .052], uniforms.uHot.value, .35, 0, 3);
      }
    });
    const hand = joint(elbow, [0, -.298, 0], part => {
      part.add([0, -.061, 0], [.08, .085, .058], shell, .78, 0, -1);
      for (let i = 0; i < 4; i++) {
        part.add([.035 * (i - 1.5), -.137, .017], [.02, i === 1 || i === 2 ? .068 : .054, .029], suit, .72, 0, -1);
      }
      part.add([side * .075, -.076, .034], [.032, .057, .04], shell, .85, 0, -1);
    });
    const thigh = joint(body, [side * .142, -.151, 0], part => {
      part.add([0, -.168, 0], [.142, .265, .15], suit, .76, 13);
      part.add([0, -.122, 0], [.146, .029, .156], red, .48);
      part.add([side * .081, -.234, .094], [.081, .079, .05], seam, .25);
      part.add([side * .081, -.202, .125], [.082, .036, .025], suit, .3);
    });
    const knee = joint(thigh, [0, -.388, 0], part => {
      part.add([0, -.16, 0], [.118, .207, .129], suit, .75, 14);
      part.add([0, -.015, .105], [.095, .094, .048], seam, .61);
      part.add([0, -.29, 0], [.113, .04, .125], metal, .44);
    });
    const boot = joint(knee, [0, -.328, 0], part => {
      part.add([0, -.027, .05], [.121, .108, .194], seam, .55);
      part.add([0, -.069, .115], [.12, .062, .15], suit, .64);
      part.add([0, -.127, .052], [.125, .032, .217], gasket, .35);
      if (!compact) for (let i = 0; i < 6; i++) {
        part.add([0, -.158, .064 * i - .107], [.111, .013, .019], metal, .33);
      }
    });
    return { side, arm, elbow, hand, thigh, knee, boot };
  });

  return {
    resize(size: number) {
      renderer.dpr = 2;
      renderer.setSize(size, size);
    },
    draw(t: number, orbit: number, pullback: number, pose: AstronautPose) {
      const { lookX, lookY, attention, wrist, adjust, brace, lift, tilt, trail } = pose;
      uniforms.uOrbit.value = orbit;
      uniforms.uFlash.value = pose.flash;
      uniforms.uSignal.value = pose.signal;
      uniforms.uGlint.value[0] = pose.glintX;
      uniforms.uGlint.value[1] = pose.glint;
      // Recede in 3D while preserving the canvas resolution and button hit area.
      scene.scale.set(1 - .12 * pullback);
      const lean = -.19 * tilt - .14 * brace + .08 * lift + .07 * adjust;
      scene.rotation.z = -.32 + .08 * Math.sin(.53 * t) + Math.max(-.21, Math.min(.21, lean));
      body.rotation.set(-.08 + .1 * trail - .09 * lift + .11 * brace,
        .51 + .06 * Math.sin(.41 * t) - .19 * attention + .12 * wrist, .04 * Math.sin(.87 * t));
      body.scale.y = 1 + .007 * Math.sin(1.7 * t);
      helmet.rotation.set(.21 + lookY * .4, .11 + lookX * .41, .05 * Math.cos(.67 * t) + .1 * wrist);
      for (const { side, arm, elbow, hand, thigh, knee, boot } of limbs) {
        const swing = Math.sin(.8 * t + side);
        const greeting = side < 0 ? lift : 0;
        const check = side < 0 ? wrist : 0;
        const spread = .52 + .1 * swing + .73 * greeting + .39 * brace + .17 * trail;
        arm.rotation.set(-.25 - .12 * swing - .33 * check + .15 * adjust,
          0, side * (spread - .4 * check) - .28 * tilt);
        elbow.rotation.set(-.63 + .48 * greeting - .87 * check + .22 * brace,
          -.46 * check, side * (.18 + 1.21 * greeting + .18 * greeting * pose.wave) + .86 * check);
        hand.rotation.set(-.12 + .2 * check, 0, side * (.08 + .52 * greeting * pose.wave));
        if (pose.reach > .001) {
          // Paired joint targets in shoulder space. At full contact the opposite
          // fingertips meet the cuff at (-.195, .211, .403) in body space.
          const reach = (joint: Transform, x: number, y: number, z: number) => {
            const r = joint.rotation;
            r.set(r.x + (x - r.x) * pose.reach, r.y + (y - r.y) * pose.reach, r.z + (z - r.z) * pose.reach);
          };
          if (side < 0) {
            reach(arm, -.594, .745, -.463);
            reach(elbow, -1.009, .881, -.344);
            reach(hand, -.25, 0, 0);
          } else {
            reach(arm, -1.78 + .215 * pose.tap, -.117, -.016);
            reach(elbow, .302, .036, -1.081);
            reach(hand, .44 + .185 * pose.tap, 0, -.207);
          }
        }
        thigh.rotation.set((side < 0 ? -1.01 : -.38) + .14 * swing + side * .21 * adjust,
          0, side * (.33 + .11 * trail) - .15 * brace - .19 * tilt);
        knee.rotation.x = (side < 0 ? 1.46 : .78) + .13 * Math.cos(.69 * t + side) - .2 * brace + .12 * trail;
        boot.rotation.x = .18 + .08 * swing - .11 * trail;
      }
      renderer.render({ scene, camera, sort: false, frustumCull: false });
    },
    dispose() {
      for (const mesh of meshes) mesh.geometry.remove();
      program.remove();
    },
  };
}
