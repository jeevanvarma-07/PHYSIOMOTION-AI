import { Motion, angle, points, templates } from "./motion.js";
import { TrackingGate, sampleTracked, recordFrame, trackingStats } from "./tracking.js";

export function evaluate({ plan, frames, expected }) {
  if (!Number.isInteger(expected) || expected < 0 || !frames.length)
    throw Error("Reference count and frames required");
  if (
    !Object.hasOwn(templates, plan.exercise) ||
    !["Left", "Right"].includes(plan.side) ||
    ![plan.origin, plan.target].every(
      (v) => Number.isFinite(v) && v >= 0 && v <= 180,
    ) ||
    (plan.target - plan.origin) * templates[plan.exercise].sign < 5 ||
    ![plan.reps, plan.sets].every((n) => Number.isInteger(n) && n > 0) ||
    !Number.isFinite(plan.hold ?? 0) ||
    (plan.hold ?? 0) < 0
  )
    throw Error("Invalid replay plan");
  const gate = new TrackingGate(plan),
    stats = trackingStats();
  const original = new Motion(plan, 2),
    guarded = new Motion(plan);
  let crossings = 0,
    beyond = false,
    bad = false,
    last = -1,
    angleError = 0,
    refs = 0;
  for (const { time, poses, width, height, referenceAngle } of frames) {
    if (
      !Number.isFinite(time) ||
      time <= last ||
      !Array.isArray(poses) ||
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      poses.some((pose) => !Array.isArray(pose) || pose.length !== 33) ||
      (referenceAngle != null &&
        (!Number.isFinite(referenceAngle) ||
          referenceAngle < 0 ||
          referenceAngle > 180)) ||
      !(width > 0 && height > 0)
    )
      throw Error("Invalid frame");
    last = time;
    const raw =
      poses.length === 1 ? angle(points(poses[0], plan), width, height) : null;
    if (raw != null) {
      const target = (raw - plan.target) * templates[plan.exercise].sign >= 0;
      if (target && !beyond) crossings++;
      beyond = target;
    }
    original.sample(raw, time);
    const frame = gate.read(poses, width, height, time, guarded);
    bad = recordFrame(stats, frame.reason, bad);
    sampleTracked(guarded, frame, time);
    if (frame.value !== null && Number.isFinite(referenceAngle)) {
      angleError += Math.abs(frame.value - referenceAngle);
      refs++;
    }
  }
  const rejected = Object.values(stats.excluded).reduce((a, b) => a + b, 0);
  const counts = [crossings, original.events.length, guarded.events.length];
  return {
    expected,
    threshold: counts[0],
    previous: counts[1],
    current: counts[2],
    absoluteCountErrors: counts.map((n) => Math.abs(n - expected)),
    accepted: stats.frames - rejected,
    referenceAnglesAccepted: refs,
    meanAbsoluteAngleError: refs ? angleError / refs : null,
    stats,
    events: guarded.events,
    lost: guarded.lost,
    partial: guarded.partial,
    seconds: last - frames[0].time,
  };
}

export function fixture(
  mode = "normal",
  exercise = "knee",
  side = "Left",
  width = 600,
  height = 600,
) {
  const reverse = templates[exercise].sign < 0;
  const offset = Number(side === "Right");
  const [a, b, c] = templates[exercise].joints.map((j) => j + offset);
  const plan = {
    exercise,
    side,
    origin: reverse ? 140 : 40,
    target: reverse ? 60 : 120,
    sets: 1,
    reps: 2,
  };
  const frames = [];
  function push(degrees, tilt = 0, failure = "") {
    const referenceAngle = reverse ? 180 - degrees : degrees;
    const perturbation =
      mode === "jitter" ? 3 * Math.sin(frames.length * 1.3) : 0;
    const rad = ((referenceAngle + perturbation) * Math.PI) / 180;
    const p = (x, y) => ({ x, y, visibility: 1 });
    const lm = Array(33).fill(null);
    const size = 0.18 * Math.min(width, height);
    const dx = size / width,
      dy = size / height;
    const direction = side === "Left" ? 1 : -1;
    lm[a] = p(0.5 - direction * dx, 0.48);
    lm[b] = p(0.5, 0.48);
    lm[c] = p(0.5 - direction * dx * Math.cos(rad), 0.48 + dy * Math.sin(rad));
    if (templates[exercise].joints[1] === 25)
      lm[11 + offset] = p(
        lm[a].x + (0.25 * Math.tan((tilt * Math.PI) / 180) * height) / width,
        0.23,
      );
    if (failure === "hidden") lm[c].visibility = 0.1;
    if (failure === "short") lm[c] = p(0.501, 0.48);
    if (failure === "outside") lm[c].x = 1.1;
    if (failure === "noTorso") lm[11 + offset] = null;
    frames.push({
      time:
        frames.length / 25 + (mode === "gap" && frames.length >= 55 ? 0.5 : 0),
      referenceAngle,
      width,
      height,
      poses: failure === "absent" ? [] : failure === "crowd" ? [lm, lm] : [lm],
    });
  }
  for (let i = 0; i < 25; i++) push(30);
  if (mode === "jump") {
    for (let i = 0; i < 12; i++) push(138);
    for (let i = 0; i < 18; i++) push(30);
  } else {
    for (let cycle = 0; cycle < 2; cycle++) {
      const top = mode === "partial" && cycle === 0 ? 90 : 135;
      for (let i = 1; i <= 22; i++)
        push(30 + ((top - 30) * i) / 22, cycle ? i * 0.6 : 0);
      for (let i = 0; i < 16; i++)
        push(top, cycle ? 13.2 : 0, i === 8 && cycle === 0 ? mode : "");
      for (let i = 21; i >= 0; i--)
        push(30 + ((top - 30) * i) / 22, cycle ? i * 0.6 : 0);
      for (let i = 0; i < 15; i++) push(30);
    }
  }
  const expected =
    mode === "jump"
      ? 0
      : ["normal", "noTorso", "jitter"].includes(mode)
        ? 2
        : 1;
  return { plan, frames, expected };
}

export const scenarios = {
  normal: "Two complete reps",
  partial: "Short first rep",
  hidden: "Hidden joint",
  absent: "Person leaves",
  crowd: "Second person",
  outside: "Joint outside frame",
  short: "Collapsed segment",
  jump: "Instant jump",
  gap: "Camera delay",
  jitter: "Angle jitter",
};
export function summarize(rows) {
  const sum = (fn) => rows.reduce((n, r) => n + fn(r), 0);
  const accepted = sum((r) => r.accepted);
  const refs = sum((r) => r.referenceAnglesAccepted);
  return {
    cases: rows.length,
    performed: sum((r) => r.performed),
    observable: sum((r) => r.expected),
    counted: sum((r) => r.current),
    frames: sum((r) => r.stats.frames),
    accepted,
    refs,
    angleMAE: refs
      ? sum(
          (r) => r.referenceAnglesAccepted * (r.meanAbsoluteAngleError ?? 0),
        ) / refs
      : null,
    methods: ["threshold", "previous", "current"].map((method) => ({
      method,
      exact: sum((r) => Number(r[method] === r.expected)),
      over: sum((r) => Math.max(0, r[method] - r.expected)),
      under: sum((r) => Math.max(0, r.expected - r[method])),
      countMAE: rows.length
        ? sum((r) => Math.abs(r[method] - r.expected)) / rows.length
        : null,
    })),
  };
}
export function benchmark() {
  const rows = [];
  for (const scenario of Object.keys(scenarios))
    for (const exercise of Object.keys(templates))
      for (const side of ["Left", "Right"])
        for (const [width, height] of [
          [640, 480],
          [480, 640],
        ]) {
          const { events, ...result } = evaluate(
            fixture(scenario, exercise, side, width, height),
          );
          const performed =
            scenario === "jump" ? 0 : scenario === "partial" ? 1 : 2;
          rows.push({
            scenario,
            exercise,
            side,
            width,
            height,
            performed,
            ...result,
          });
        }
  return {
    protocol:
      "Synthetic landmarks v1 · observable reps · no human accuracy estimate",
    summary: summarize(rows),
    rows,
  };
}

export function evaluateBatch(records) {
  if (!Array.isArray(records) || !records.length)
    throw Error("Provide a nonempty array of labelled trials");
  const rows = records.map((record, index) => {
    if (
      !Number.isInteger(record.performed) ||
      record.performed < record.expected
    )
      throw Error(
        "Each trial needs a physical cycle count at least as large as the observable count",
      );
    const { events, ...stats } = evaluate(record);
    return {
      trial: index + 1,
      exercise: record.plan.exercise,
      side: record.plan.side,
      labelledAngles: record.frames.filter((f) => f.referenceAngle != null)
        .length,
      performed: record.performed,
      ...stats,
    };
  });
  const summary = summarize(rows);
  summary.labelledAngles = rows.reduce((sum, r) => sum + r.labelledAngles, 0);
  summary.physicalCountMAE =
    rows.reduce((sum, r) => sum + Math.abs(r.current - r.performed), 0) /
    rows.length;
  return {
    protocol:
      "User-supplied annotations · raw included angles on accepted frames · label quality unverified",
    summary,
    rows,
  };
}
