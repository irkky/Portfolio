export interface FlightArea {
  width: number;
  height: number;
  size: number;
  phone: boolean;
  margin: number;
  right: number;
  bottom: number;
  x: number;
  y: number;
}

export interface Meteor {
  x: number;
  y: number;
  phase: number;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const unit = (n: number) => clamp(n, 0, 1);
const smooth = (n: number) => unit(n) ** 2 * (3 - 2 * unit(n));
const envelope = (age: number, duration: number, ramp: number) =>
  smooth(age / ramp) * smooth((duration - age) / ramp);

// The bottom-right corner of the *canvas* must clear the photon ring and
// every line of copy. Pick the widest useful rectangle, keeping room to drift.
export function flightArea(width: number, height: number, obstacles: { left: number; top: number }[]): FlightArea | null {
  const phone = width < 640;
  const goal = phone ? clamp(width * .17, 54, 74)
    : width < 1024 ? clamp(width * .115, 90, 110) : clamp(width * .091, 120, 150);
  const radius = .24 * Math.min(width, height); // Includes the disk pulse.
  const centerY = height * (phone ? .28 : .5);
  for (let size = Math.round(goal * 1.2); ; size = Math.max(64, size - 6)) {
    const margin = 16 + size / 2;
    let best: FlightArea | null = null;
    let score = -1;
    for (let right = Math.floor(width * .32); right >= Math.ceil(margin); right--) {
      const gap = Math.max(0, width / 2 - right - size / 2);
      let bottom = height * .4;
      if (gap < radius) bottom = Math.min(bottom, centerY - Math.sqrt(radius ** 2 - gap ** 2) - size / 2);
      for (const rect of obstacles) {
        if (rect.left < right + margin) bottom = Math.min(bottom, rect.top - margin);
      }
      if (bottom < margin) continue;
      const value = (right - margin + 1) * (Math.min(bottom - margin, phone ? 34 : 150) + 30);
      if (value <= score) continue;
      score = value;
      const pad = Math.min(phone ? 6 : 20, (bottom - margin) / 2);
      const x = clamp(width * .14, margin + Math.min((right - margin) / 2, phone ? 6 : 20), right);
      const y = clamp(height * (phone ? .105 : .19), margin + pad, bottom - pad);
      best = { width, height, size, phone, margin, right, bottom, x, y };
    }
    if (best || size === 64) return best;
  }
}

export type AstronautPose = {
  lookX: number; lookY: number; attention: number; lift: number; wave: number;
  wrist: number; adjust: number; brace: number; tilt: number; trail: number;
  flash: number; glint: number; glintX: number;
  reach: number; tap: number; signal: number;
};

export interface AssistantGesture {
  age: number;
  lookX: number;
  lookY: number;
}

const restPose = (): AstronautPose => ({
  lookX: 0, lookY: 0, attention: 0, lift: 0, wave: 0, wrist: 0,
  adjust: 0, brace: 0, tilt: 0, trail: 0, flash: 0, glint: 0, glintX: 0,
  reach: 0, tap: 0, signal: 0,
});

const delays = { scan: [12, 10], adjust: [18, 12], wrist: [25, 20] };
type Gesture = keyof typeof delays;
const gestures = Object.keys(delays) as Gesture[];
const durations = { scan: 2.8, adjust: 2.6, wrist: 2.8 };

// Hero time pauses offscreen. Chat age follows the dialog's wall clock.
export class AstronautBehavior {
  readonly pose = restPose();
  x = 0;
  y = 0;
  time = 0;
  private start = -Infinity;
  private waveAt = -Infinity;
  private meteorAt = -Infinity;
  private skyX = 0;
  private skyY = 0;
  private idle: Gesture | null = null;
  private idleAt = -Infinity;
  private quietUntil = 0;
  private due = { scan: 0, adjust: 0, wrist: 0 };
  private velocityX = 0;
  private velocityY = 0;
  private target: { x: number; y: number } | null = null;
  private released = -Infinity;
  private releaseX = 0;
  private releaseY = 0;
  private wasStill = false;
  private gravity = false;

  canAcknowledge() {
    return !this.target && this.time - this.released >= 2.6 && !this.gravity && !this.wasStill;
  }

  private schedule(kind: Gesture) {
    const [min, range] = delays[kind];
    this.due[kind] = this.time + min + Math.random() * range;
  }

  greet() {
    if (this.target || this.time - this.waveAt < 2) return;
    this.waveAt = this.time;
  }

  drag(area: FlightArea, x: number, y: number) {
    this.waveAt = -Infinity;
    this.target = { x: clamp(x, area.margin, area.right), y: clamp(y, area.margin, area.bottom) };
  }

  release(vx = 0, vy = 0) {
    if (!this.target) return;
    this.releaseX = this.target.x;
    this.releaseY = this.target.y;
    this.target = null;
    this.velocityX = clamp(vx, -180, 180);
    this.velocityY = clamp(vy, -150, 150);
    this.released = this.time;
  }

  step(area: FlightArea, now: number, pulseAge: number, pullback: number, meteor: Meteor | null,
    pointerX: number, pointerY: number, facing: boolean, still: boolean,
    assistantOpen = false, cue?: AssistantGesture) {
    const { size, phone, margin, right, bottom } = area;
    const pose = this.pose;
    const dt = clamp(now - this.time, 0, .1);
    if (now < this.time || this.start === -Infinity || still || this.wasStill) {
      this.start = this.wasStill ? now - 1.35 : now;
      this.wasStill = still;
      this.time = now;
      this.x = area.x;
      this.y = area.y;
      this.waveAt = this.released = this.meteorAt = -Infinity;
      this.idle = this.target = null;
      this.quietUntil = now + 10;
      Object.assign(pose, restPose());
      if (still) return 1;
      for (const kind of gestures) this.schedule(kind);
    }
    this.time = now;
    const intro = smooth((now - this.start - .45) / .9);
    const speed = phone ? .28 : 1;
    const dx = pointerX - this.x, dy = pointerY - this.y;
    const near = smooth(1 - Math.hypot(dx, dy) / (size * 2.2));
    const returning = now - this.released < 2.6;
    const waveAge = now - this.waveAt;
    const gravity = pulseAge < 1.8 && !this.target && now - pulseAge > this.released;
    this.gravity = gravity;
    if (gravity || assistantOpen) this.waveAt = -Infinity;
    const waving = waveAge < 2 && !gravity && !assistantOpen;
    const busy = this.target || gravity || waving || returning || assistantOpen;
    const chat = assistantOpen && this.canAcknowledge() ? cue : undefined;
    const attentive = facing || near > .01;
    if (meteor && !busy && !attentive) {
      this.meteorAt = now;
      this.skyX = meteor.x;
      this.skyY = meteor.y;
      pose.glintX = meteor.phase;
    }
    const watching = now - this.meteorAt < .32 && !busy && !attentive;
    const interrupted = busy || attentive || watching || pullback > 0;
    if (interrupted || (this.idle && now - this.idleAt >= durations[this.idle])) {
      this.idle = null;
      this.quietUntil = Math.max(this.quietUntil, now + 2);
    } else if (!this.idle && now >= this.quietUntil) {
      const next = gestures.find(kind => now >= this.due[kind]);
      if (next) {
        this.idle = next;
        this.idleAt = now;
        this.schedule(next);
      }
    }

    const age = now - this.idleAt;
    const gesture = this.idle ? envelope(age, durations[this.idle], .6) : 0;
    const ease = 1 - Math.exp(-dt * 10);
    const blend = (current: number, target: number) => current + (target - current) * ease;
    const pull = gravity ? Math.sin(pulseAge * Math.PI / 1.23) * Math.exp(-1.3 * pulseAge) * 1.9 * smooth((1.8 - pulseAge) / .45) : 0;
    pose.brace = blend(pose.brace, Math.max(0, pull));
    pose.flash = Math.max(0, pull);
    pose.lift = blend(pose.lift, waving ? envelope(waveAge - .1, 1.8, .38) : 0);
    pose.wave = blend(pose.wave, waving ? Math.sin(4 * Math.PI * unit((waveAge - .42) / 1.12)) : 0);
    pose.wrist = blend(pose.wrist, this.idle === "wrist" ? gesture : 0);
    pose.adjust = blend(pose.adjust, this.idle === "adjust" ? gesture * Math.sin(2.4 * age) : 0);
    pose.attention = blend(pose.attention, waving || (!busy && facing) ? 1 : 0);
    pose.glint = blend(pose.glint, watching && meteor ? envelope(meteor.phase, 1, .22) : 0);
    // Keep contact and the light in sync with the header pulse even at low frame rates.
    pose.reach = chat ? smooth((chat.age - .4) / .46) * smooth((2.18 - chat.age) / .68) : blend(pose.reach, 0);
    pose.tap = chat ? envelope(chat.age - .72, .43, .19) : blend(pose.tap, 0);
    pose.signal = chat ? envelope(chat.age - .6, .65, .325) : 0;

    let lookX = 0, lookY = 0;
    if (gravity) {
      lookX = .55;
      lookY = .68;
    } else if (chat) {
      const turn = envelope(chat.age - .2, 1.9, .35);
      const nod = envelope(chat.age - 1.06, .42, .2);
      lookX = chat.lookX * turn;
      lookY = clamp(chat.lookY * turn + .67 * nod, -1, 1);
    } else if (waving || (!busy && facing)) {
      lookX = -1;
      lookY = -.55;
    } else if (!busy && attentive) {
      lookX = clamp(dx / size, -1, 1) * near;
      lookY = clamp(dy / size, -1, 1) * near;
    } else if (watching) {
      lookX = clamp((this.skyX - this.x / area.width) * 1.1, 0, 1);
      lookY = clamp((this.skyY - this.y / area.height) * 4 - .45, -1, .3);
    } else if (this.idle === "wrist") {
      lookX = -.85 * gesture;
      lookY = gesture;
    } else if (this.idle === "scan") {
      lookX = .82 * Math.cos(age * 1.4) * gesture;
      lookY = -.58 * gesture;
    }
    pose.lookX = blend(pose.lookX, lookX);
    pose.lookY = blend(pose.lookY, lookY);

    const homeX = area.x + speed * (17 * Math.sin(now * .43) + pull * 39 - 25 * (1 - intro));
    const homeY = area.y + speed * (13 * Math.sin(now * .67) + pull * 19 + 30 * pullback);
    const oldX = this.x, oldY = this.y;
    if (this.target) {
      const follow = 1 - Math.exp(-30 * dt);
      this.x += (this.target.x - this.x) * follow;
      this.y += (this.target.y - this.y) * follow;
    } else if (returning) {
      // Critically damped return relative to the moving home pose. Evaluate
      // directly from release time so dropped frames never add energy.
      const elapsed = now - this.released;
      const decay = Math.exp(-3.6 * elapsed);
      const weight = (1 + 3.6 * elapsed) * decay;
      this.x = homeX + (this.releaseX - homeX) * weight + this.velocityX * elapsed * decay;
      this.y = homeY + (this.releaseY - homeY) * weight + this.velocityY * elapsed * decay;
    } else {
      this.x = homeX;
      this.y = homeY;
    }
    this.x = clamp(this.x, margin, right);
    this.y = clamp(this.y, margin, bottom);
    const moving = this.target || returning;
    pose.tilt = blend(pose.tilt, moving && dt ? clamp((this.x - oldX) / (dt * 320), -1, 1) : 0);
    pose.trail = blend(pose.trail, moving && dt ? clamp((this.y - oldY) / (dt * 280), -1, 1) : 0);
    return intro;
  }
}
