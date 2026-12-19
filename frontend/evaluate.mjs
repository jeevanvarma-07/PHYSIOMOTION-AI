// Offline regression harness. Inputs contain timestamps, arrays of MediaPipe
// normalized poses and independently supplied reference counts. No video.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { Motion, angle, points, templates } from "./src/motion.js";
import { TrackingGate, recordFrame, trackingStats } from "./src/tracking.js";

export function evaluate({ plan, frames, expected }) {
  if (!Number.isInteger(expected) || expected < 0 || !frames.length)
    throw Error("Reference count and frames required");
  const gate = new TrackingGate(plan),
    stats = trackingStats();
  const original = new Motion(plan),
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
    const frame = gate.read(poses, width, height, time);
    bad = recordFrame(stats, frame.reason, bad);
    guarded.sample(frame.value, time, frame.tilt);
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
    seconds: last,
  };
}

export function fixture(mode = "normal") {
  const plan = {
    exercise: "knee",
    side: "Left",
    origin: 40,
    target: 120,
    sets: 1,
    reps: 2,
  };
  const frames = [];
  function push(degrees, tilt = 0, failure = "") {
    const rad = (degrees * Math.PI) / 180;
    const p = (x, y) => ({ x, y, visibility: 1 });
    const lm = Array(33).fill(null);
    lm[23] = p(0.32, 0.48);
    lm[25] = p(0.5, 0.48);
    lm[27] = p(0.5 - 0.18 * Math.cos(rad), 0.48 + 0.18 * Math.sin(rad));
    lm[11] = p(0.32 + 0.25 * Math.tan((tilt * Math.PI) / 180), 0.23);
    if (failure === "hidden") lm[27].visibility = 0.1;
    if (failure === "short") lm[27] = p(0.501, 0.48);
    if (failure === "outside") lm[27].x = 1.1;
    if (failure === "noTorso") lm[11] = null;
    frames.push({
      time: frames.length / 25,
      width: 600,
      height: 600,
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
    mode === "jump" ? 0 : ["normal", "noTorso"].includes(mode) ? 2 : 1;
  return { plan, frames, expected };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  if (process.argv[2])
    console.log(
      JSON.stringify(
        evaluate(JSON.parse(readFileSync(process.argv[2], "utf8"))),
        null,
        2,
      ),
    );
  else {
    console.log(
      "Synthetic engineering cases only. Counts refer to fully observable cycles.",
    );
    console.table(
      [
        "normal",
        "partial",
        "hidden",
        "absent",
        "crowd",
        "outside",
        "short",
        "jump",
      ].map((name) => {
        const { expected, threshold, previous, current, accepted, stats } =
          evaluate(fixture(name));
        return {
          name,
          expected,
          threshold,
          previous,
          current,
          accepted,
          total: stats.frames,
        };
      }),
    );
  }
}
