import test from "node:test";
import assert from "node:assert/strict";
import { liveCue, cameraHint } from "./src/liveCue.js";
import { Motion } from "./src/motion.js";

const plan = {
  exercise: "elbow",
  side: "Left",
  origin: 140,
  target: 60,
  hold: 2,
  sets: 1,
  reps: 1,
};
test("elbow cue follows the counter through hold, return and completion", () => {
  const m = new Motion(plan);
  let time = 0;
  const sample = (angle, n) => {
    for (let i = 0; i < n; i++) m.sample(angle, (time += 0.05));
    return liveCue(m);
  };
  assert.equal(sample(150, 6).title, "Ready");
  assert.equal(sample(100, 6).title, "Rep in progress");
  assert.match(sample(50, 12).detail, /remaining/);
  assert.equal(sample(50, 44).title, "Target reached");
  assert.equal(sample(100, 5).title, "Returning to start");
  assert.equal(sample(150, 12).kind, "done");
  assert.equal(m.events.length, 1);
});
test("tracking rejection overrides movement, speed and torso cues", () => {
  const m = {
    plan: { ...plan, speed: 50, trunkLimit: 10 },
    events: [],
    value: 90,
    rep: {},
    tilt: 20,
    startTilt: 5,
    speed: -75,
    phase: "Moving",
  };
  assert.match(liveCue(m).title, /Torso/);
  assert.match(liveCue(m, "crowd").detail, /one person/);
  assert.match(liveCue(m, "gap").detail, /frames/);
  m.tilt = null;
  assert.equal(liveCue(m).title, "Above planned speed");
  m.speed = 50;
  assert.equal(liveCue(m).title, "Rep in progress");
  assert.match(cameraHint("outside", plan), /wrist/);
});
test("lost tracking clears the hold and cannot count the interrupted rep", () => {
  const m = new Motion(plan);
  for (let i = 0; i < 20; i++) m.sample(i < 6 ? 150 : 50, i / 20);
  assert.equal(liveCue(m).title, "Hold at target");
  m.sample(null, 1);
  assert.equal(liveCue(m, "hidden").title, "Tracking unavailable");
  m.sample(50, 1.05);
  assert.equal(liveCue(m).title, "Waiting for start");
  assert.equal(m.partial, 1);
  assert.equal(m.events.length, 0);
});
