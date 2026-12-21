import test from "node:test";
import assert from "node:assert/strict";
import { SetupCheck, setupView, jointStatus } from "./src/setupCheck.js";

const point = (x, visibility = 1) => ({ x, y: 0.5, visibility });
test("joint guidance distinguishes visibility, borders and missing data", () => {
  assert.equal(jointStatus(null), "Hidden");
  assert.equal(jointStatus(point(0.5, 0.64)), "Hidden");
  assert.equal(jointStatus(point(0.96)), "Near edge");
  assert.equal(jointStatus(point(0.95, 0.65)), "Visible");
  assert.equal(jointStatus(point(-0.1)), "Outside");
  assert.equal(jointStatus(point(NaN)), "Hidden");
});
test("each exercise identifies the affected joint and ignores ambiguous poses", () => {
  for (const [exercise, joint] of [
    ["elbow", "wrist"],
    ["shoulder", "elbow"],
    ["knee", "ankle"],
  ]) {
    const plan = { exercise };
    const visible = [point(0.2), point(0.4)];
    assert.match(
      setupView(plan, [...visible, null], "hidden", 0).hint,
      new RegExp(joint),
    );
    assert.match(
      setupView(plan, [...visible, point(0.99)], null, 1).hint,
      new RegExp(joint),
    );
    const crowd = setupView(plan, null, "crowd", 0);
    assert.match(crowd.hint, /one person/);
    assert.ok(crowd.joints.every((j) => j.state === "Waiting"));
  }
});
test("stable interval resets on gradual drift, frame gaps, tracking loss and clock reversal", () => {
  const check = new SetupCheck();
  for (let i = 0; i <= 10; i++) assert.ok(check.read(30 + i, 100 * i) < 1);
  check.reset();
  assert.equal(check.read(30, 0), 0);
  assert.equal(check.read(35, 350), 0.5);
  assert.equal(check.read(30, 700), 1);
  assert.equal(check.read(30, 1051), 0);
  assert.equal(check.read(null, 1150), 0);
  assert.equal(check.read(30, 1250), 0);
  assert.equal(check.read(30, 1350) > 0, true);
  assert.equal(check.read(30, 1349), 0);
});
