// Run with node --import tsx --test scripts/astronaut.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { AstronautBehavior, flightArea } from "../client/src/lib/astronautBehavior.ts";

const area = flightArea(1280, 736, [{ left: 90, top: 300 }]);
function advance(pilot, frames, options = {}) {
  const { meteor = null, facing = false, pulse = -Infinity, open = false, openedAt } = options;
  for (let frame = 0; frame < frames; frame++) {
    const t = pilot.time + 1 / 30;
    const cue = openedAt == null ? undefined : { age: t - openedAt, lookX: .75, lookY: -.55 };
    pilot.step(area, t, t - pulse, 0, meteor, Infinity, Infinity, facing, false, open, cue);
  }
}

test("chat turns the helmet, brings the hands together, pulses once and nods before resting", () => {
  const pilot = new AstronautBehavior();
  advance(pilot, 60);
  pilot.greet();
  const chat = { open: true, openedAt: pilot.time, facing: true, meteor: { x: .88, y: .1, phase: .5 } };
  advance(pilot, 18, chat);
  assert.ok(pilot.pose.lookX > .55 && pilot.pose.lookY < -.4);
  assert.equal(pilot.pose.signal, 0);
  advance(pilot, 10, chat);
  assert.ok(pilot.pose.reach === 1 && pilot.pose.tap > .99 && pilot.pose.signal > .99);
  assert.equal(pilot.pose.glint + pilot.pose.lift, 0);
  advance(pilot, 12, chat);
  assert.ok(pilot.pose.lookY > -.15 && pilot.pose.reach === 1);
  assert.equal(pilot.pose.signal + pilot.pose.tap, 0);
  advance(pilot, 26, chat);
  assert.equal(pilot.pose.reach, 0);
  advance(pilot, 1500, { open: true, facing: true });
  assert.equal(pilot.pose.wrist + pilot.pose.signal + pilot.pose.adjust + pilot.pose.attention, 0);
  assert.ok(Math.abs(pilot.pose.lookX) < .01);
});

test("drag, release and gravity take priority and closing chat cancels the light", () => {
  const pilot = new AstronautBehavior();
  advance(pilot, 60);
  pilot.drag(area, 290, 120);
  assert.equal(pilot.canAcknowledge(), false);
  pilot.release();
  advance(pilot, 30);
  assert.equal(pilot.canAcknowledge(), false);
  advance(pilot, 55);
  assert.equal(pilot.canAcknowledge(), true);
  const chat = { open: true, openedAt: pilot.time };
  advance(pilot, 28, chat);
  assert.ok(pilot.pose.signal > .99);
  advance(pilot, 1);
  assert.equal(pilot.pose.signal, 0);
  assert.ok(pilot.pose.reach > 0 && pilot.pose.reach < 1);
  advance(pilot, 24, { open: true, pulse: pilot.time });
  assert.equal(pilot.canAcknowledge(), false);
  assert.ok(pilot.pose.brace > .1 && pilot.pose.reach < .01);
});

test("the full canvas clears the title and the central shadow, including at the drag limits", () => {
  for (const [width, height, top] of [[320, 541, 114], [375, 603, 130], [390, 780, 205],
    [768, 960, 350], [1024, 704, 225], [1440, 836, 285], [1920, 1016, 396]]) {
    const box = flightArea(width, height, [{ left: 35, top }]);
    assert.ok(box);
    const half = box.size / 2;
    assert.ok(box.right <= width * .32 && box.bottom <= height * .4);
    assert.ok(box.bottom + half + 16 <= top);
    assert.ok(box.x >= half + 16 && box.y >= half + 16);
    const dx = Math.max(0, width * .5 - box.right - half);
    const dy = Math.max(0, height * (box.phone ? .28 : .5) - box.bottom - half);
    assert.ok(Math.hypot(dx, dy) >= Math.min(width, height) * .24 - .001);
  }
  assert.equal(flightArea(120, 100, []), null);
});

test("the spring respects both bounds, coasts on release and returns to the moving orbit", () => {
  const pilot = new AstronautBehavior();
  const baseline = new AstronautBehavior();
  advance(pilot, 60);
  pilot.drag(area, 10000, -500);
  advance(pilot, 15);
  assert.ok(Math.abs(pilot.x - area.right) < .01 && Math.abs(pilot.y - area.margin) < .01);
  pilot.drag(area, 250, 150);
  advance(pilot, 15);
  pilot.release(1000, 0);
  advance(pilot, 1);
  assert.ok(pilot.x > 250 && pilot.x < 257);
  advance(pilot, 80);
  advance(baseline, 171);
  assert.equal(pilot.x, baseline.x);
  assert.equal(pilot.y, baseline.y);
});

test("idle gestures are spaced out and the wrist check yields to attention", t => {
  t.mock.method(Math, "random", () => 0);
  const pilot = new AstronautBehavior();
  advance(pilot, 300);
  assert.equal(pilot.pose.lookX, 0);
  advance(pilot, 90);
  assert.ok(pilot.pose.lookY < -.4);
  advance(pilot, 170);
  assert.ok(pilot.pose.adjust > .4);
  // At minimum intervals, the second scan starts at 24s. The wrist check
  // waits for it and the quiet gap to finish instead of overlapping it.
  advance(pilot, 230);
  assert.equal(pilot.pose.wrist, 0);
  advance(pilot, 115);
  assert.ok(pilot.pose.wrist > .95 && pilot.pose.lookY > .9);
  advance(pilot, 12, { facing: true });
  assert.ok(pilot.pose.wrist < .03 && pilot.pose.attention > .95);
});

test("a wave interrupts meteor tracking, ignores repeated clicks and yields to gravity", () => {
  const pilot = new AstronautBehavior();
  const meteor = { x: .87, y: .06, phase: .4 };
  advance(pilot, 60);
  advance(pilot, 18, { meteor });
  assert.ok(pilot.pose.glint > .9 && pilot.pose.lookY < -.5);
  pilot.greet();
  advance(pilot, 26, { meteor });
  assert.ok(pilot.pose.glint < .01 && pilot.pose.lift > .95);
  pilot.greet();
  advance(pilot, 6);
  assert.ok(pilot.pose.lift > .95);
  advance(pilot, 15, { pulse: pilot.time });
  assert.ok(pilot.pose.brace > .8 && pilot.pose.lift < .02);
  pilot.step(area, 0, Infinity, 0, null, Infinity, Infinity, false, true);
  assert.deepEqual(pilot.pose, new AstronautBehavior().pose);
  assert.equal(pilot.x, area.x);
});
