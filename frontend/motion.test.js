import test from "node:test";
import assert from "node:assert/strict";
import { Motion, points, angle } from "./src/motion.js";

test("aspect, sides, confidence and degeneracy", () => {
  const p = (x, y) => ({ x, y, visibility: 1 });
  const a = p(0, 0),
    b = p(0.25, 0),
    c = p(0.5, 0.5);
  const lm = { 11: a, 13: b, 15: c, 12: c, 14: b, 16: a };
  for (const side of ["Left", "Right"])
    assert.equal(angle(points(lm, { side, exercise: "elbow" }), 200, 100), 135);
  for (const z of [
    undefined,
    b,
    { ...a, visibility: 0.2 },
    p(NaN, 0),
    p(1.1, 0),
  ])
    assert.equal(angle([z, b, c], 200, 100), null);
});
export function trace(exercise = "knee", mode = "normal", dt = 0.04) {
  const reverse = exercise === "elbow";
  const m = new Motion({
    exercise,
    origin: reverse ? 140 : 40,
    target: reverse ? 60 : 120,
    reps: 3,
    sets: 1,
    hold: mode === "short" ? 2 : 0,
  });
  let t = 0;
  function feed(v, n = 15) {
    for (let i = 0; i < n; i++) {
      t += dt;
      m.sample(reverse ? 180 - v : v, t);
    }
  }
  feed(30);
  feed(70);
  if (mode !== "partial") feed(135);
  if (mode === "gap") t += 1;
  if (mode === "lost") m.sample(null, (t += dt));
  if (mode === "pause") m.reset();
  if (mode === "noise")
    for (let i = 0; i < 30; i++) feed(120 + (-1) ** i * 3, 1);
  feed(30, 25);
  return m;
}
for (const exercise of ["knee", "elbow", "shoulder"])
  for (const dt of [0.025, 0.12]) {
    test(exercise + " " + dt, () => {
      const m = trace(exercise, "noise", dt);
      assert.equal(m.events.length, 1);
      assert.ok(m.events[0].peak > 0);
    });
  }
for (const mode of ["partial", "lost", "gap", "pause", "short"])
  test(mode, () => assert.equal(trace("knee", mode).events.length, 0));
test("velocity and invalid timestamps", () => {
  const m = new Motion({ exercise: "knee" });
  m.sample(10, 1);
  m.sample(20, 1.1);
  assert.ok(Math.abs(m.speed - 100 * (1 - Math.exp(-0.1 / 0.06))) < 0.001);
  m.sample(30, 1.1);
  assert.equal(m.speed, null);
  m.sample(50, 2);
  assert.equal(m.speed, null);
});

test("recovery retains completed reps and cannot finish a pre-interruption movement", () => {
  const prior = trace();
  let time = prior.last;
  function feed(engine, value) {
    for (let i = 0; i < 20; i++) engine.sample(value, (time += 0.04));
  }
  feed(prior, 135);
  assert.ok(prior.rep);
  prior.reset();
  assert.equal(prior.partial, 1);
  const restored = Object.assign(new Motion(prior.plan), {
    events: structuredClone(prior.events), partial: prior.partial, lost: prior.lost,
  });
  feed(restored, 135);
  feed(restored, 30);
  assert.equal(restored.events.length, 1);
  feed(restored, 135);
  feed(restored, 30);
  assert.equal(restored.events.length, 2);
  assert.equal(restored.partial, 1);
  assert.deepEqual(restored.events[0], prior.events[0]);
});
