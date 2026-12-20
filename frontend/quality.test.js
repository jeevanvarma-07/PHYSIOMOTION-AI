import test from "node:test";
import assert from "node:assert/strict";
import { fixture, evaluate } from "./evaluate.mjs";
import { TrackingGate, torso } from "./src/tracking.js";
import { compare, median, sessionSeries } from "./src/baseline.js";

for (const mode of [
  "normal",
  "partial",
  "hidden",
  "absent",
  "crowd",
  "short",
  "jump",
  "outside",
  "noTorso",
]) {
  test("landmark replay " + mode, () => {
    const result = evaluate(fixture(mode));
    assert.equal(result.current, result.expected);
    if (mode === "normal" || mode === "noTorso") {
      assert.equal(result.events[0].trunk, mode === "normal" ? 0 : null);
      assert.ok(result.events[1].trunk > 10 && result.events[1].trunk <= 13.21);
    } else if (mode !== "partial") assert.ok(result.stats.excluded[mode] > 0);
    if (mode === "jump") assert.equal(result.previous, 1);
  });
}
test("frontal tilt requires bilateral visible torso, scaled for rectangular frames", () => {
  const p = (x, y) => ({ x, y, visibility: 1 });
  const lm = {
    11: p(0.4, 0.3),
    12: p(0.6, 0.3),
    23: p(0.3, 0.5),
    24: p(0.5, 0.5),
  };
  const plan = { exercise: "shoulder", side: "Right" };
  assert.ok(Math.abs(torso(lm, plan, 800, 400) - 45) < 0.0001);
  lm[11].visibility = 0.1;
  assert.equal(torso(lm, plan, 800, 400), null);
});
test("clock gaps invalidate tracking and require stable reacquisition", () => {
  const { plan, frames } = fixture(),
    gate = new TrackingGate(plan);
  const sample = (t) => gate.read(frames[0].poses, 600, 600, t);
  sample(0);
  assert.ok(sample(0.25).value);
  assert.equal(sample(0.61).reason, "gap");
  assert.equal(sample(0.65).reason, "recovering");
  assert.equal(sample(0.65).reason, "gap");
});
test("personal comparison isolates plans, patients, latest review status, time and algorithm", () => {
  assert.equal(median([1, 3, 5, 7]), 4);
  const session = (id, n = 1) => ({
    id,
    patient_id: 1,
    parent_id: 2,
    data: {
      algorithm: "v2",
      model: "a",
      started: "2026-03-01",
      ended: "2026-02-01",
      events: Array(n).fill({
        min: 30,
        max: 30 + id,
        out: 1,
        back: 1,
        hold: 0,
        mean: 4,
      }),
    },
  });
  const current = session(11);
  current.data.ended = "2026-03-02";
  const others = [
    session(4, 20),
    session(8),
    session(3),
    { ...session(7), patient_id: 2 },
    { ...session(5), parent_id: 3 },
    session(10),
    current,
  ];
  others[5].data.algorithm = "v1";
  const result = compare(current, others, (s) => [
    { data: { outcome: s.id === 3 ? "Needs follow-up" : "Approved" } },
  ]);
  assert.equal(result.prior.length, 2);
  assert.equal(result.rows[0].reference, 6);
  assert.equal(result.rows[0].delta, 5);
  assert.equal(result.rows[3].delta, null);
  const mismatch = session(13);
  mismatch.data.model = "b";
  const series = sessionSeries(
    current,
    [...others, mismatch],
    () => [],
    "range",
  );
  assert.deepEqual(
    series.rows.map((r) => r.id),
    [11, 8, 4, 3],
  );
  assert.equal(series.rows[2].value, 4);
  assert.ok(series.limit >= 11);
});
test("trend distinguishes a measured zero from absent torso data and orders by start", () => {
  const sample = (id, day, events) => ({
    id,
    patient_id: 2,
    parent_id: 5,
    data: { started: "2026-01-" + day, events },
  });
  const rows = [
    sample(2, 10, [{ trunk: null }]),
    sample(1, 12, [{ trunk: 0 }]),
    sample(3, 11, []),
  ];
  const series = sessionSeries(rows[0], rows, () => [], "trunk");
  assert.deepEqual(
    series.rows.map((r) => r.value),
    [0, null, null],
  );
  assert.equal(series.limit, 1);
  assert.equal(series.rows[1].reps, 0);
  assert.equal(series.rows[0].outcome, "Awaiting review");
});
