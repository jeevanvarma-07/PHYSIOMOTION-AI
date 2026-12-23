import test from "node:test";
import assert from "node:assert/strict";
import {
  benchmark,
  evaluate,
  fixture,
  evaluateBatch,
} from "./src/evaluation.js";
test("matrix includes both sides, all movements, two aspect ratios and ten distinct conditions", () => {
  const { rows, summary } = benchmark();
  assert.equal(
    new Set(
      rows.map((r) => [r.exercise, r.side, r.width, r.scenario].join("/")),
    ).size,
    1200,
  );
  assert.deepEqual(
    [summary.performed, summary.observable, summary.counted],
    [2040, 1320, 1320],
  );
  assert.deepEqual(
    summary.methods.map((m) => m.exact),
    [360, 960, 1200],
  );
  for (const row of rows) {
    assert.equal(row.current, row.expected);
    assert.equal(
      row.accepted +
        Object.values(row.stats.excluded).reduce((a, b) => a + b, 0),
      row.stats.frames,
    );
    if (row.scenario === "normal") assert.ok(row.meanAbsoluteAngleError < 1e-8);
    if (row.scenario === "jitter")
      assert.ok(
        row.meanAbsoluteAngleError > 1.7 && row.meanAbsoluteAngleError < 2.1,
      );
  }
});
test("reference batch separates observable and performed counts and weights only accepted labels", () => {
  const a = { ...fixture("hidden"), performed: 2 };
  const b = { ...fixture("normal", "elbow", "Right"), performed: 2 };
  for (const f of a.frames) delete f.referenceAngle;
  for (const f of b.frames) f.referenceAngle -= 4;
  const { summary, rows } = evaluateBatch([a, b]);
  assert.equal(rows[0].meanAbsoluteAngleError, null);
  assert.equal(summary.labelledAngles, 175);
  assert.equal(summary.refs, 170);
  assert.ok(Math.abs(summary.angleMAE - 4) < 1e-8);
  assert.equal(summary.physicalCountMAE, 0.5);
  assert.equal(summary.methods[2].countMAE, 0);
  assert.ok(!JSON.stringify(rows).includes('"poses"'));
});
test("reject malformed labels, invalid plans and unordered samples", () => {
  const a = fixture();
  assert.throws(() => evaluateBatch([a]));
  assert.throws(() => evaluateBatch([]));
  assert.throws(() => evaluate({ ...a, plan: { ...a.plan, side: "Unknown" } }));
  a.frames[0].referenceAngle = 181;
  assert.throws(() => evaluate(a));
  a.frames[0].referenceAngle = 30;
  a.frames[1].time = 0;
  assert.throws(() => evaluate(a));
});
