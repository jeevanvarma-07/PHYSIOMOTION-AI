import test from "node:test";
import assert from "node:assert/strict";
import { compareTrial, scoreTrials, validTrial } from "./src/trialStats.js";

const plan = { exercise: "elbow", side: "Right", origin: 140, target: 60 };
const sample = {
  plan,
  detected: 2,
  seconds: 1,
  partial: 1,
  tracking: { frames: 4, interruptions: 1, excluded: { hidden: 1 } },
  latencies: [4, 2, 1, 8],
};
test("trial checks movement direction and side", () => {
  assert.ok(validTrial(plan));
  assert.ok(!validTrial({ ...plan, side: "Unknown" }));
  assert.ok(!validTrial({ ...plan, target: 139 }));
  assert.ok(!validTrial({ ...plan, exercise: "knee" }));
});
test("trial reports count error, processing time and rejected frames, including a zero reference", () => {
  const row = compareTrial(sample, 0);
  assert.equal(row.error, 2);
  assert.equal(row.medianMs, 3);
  assert.equal(row.p95Ms, 8);
  assert.equal(row.accepted, 3);
  const summary = scoreTrials([
    row,
    compareTrial(sample, 3),
    compareTrial(sample, 2),
  ]);
  assert.deepEqual(summary, {
    trials: 3,
    exact: 1,
    countMAE: 1,
    excess: 2,
    shortfall: 1,
    coverage: 0.75,
  });
});
test("an empty trial or missing observer cannot produce a score", () => {
  assert.equal(scoreTrials([]), null);
  assert.throws(() => compareTrial(sample, NaN));
  assert.throws(() => compareTrial({ ...sample, tracking: { frames: 0 } }, 0));
  assert.throws(() => compareTrial(sample, -1));
});
