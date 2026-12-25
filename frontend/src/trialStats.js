import { templates } from "./motion.js";

export function validTrial({ exercise, side, origin, target }) {
  return (
    Object.hasOwn(templates, exercise) &&
    ["Left", "Right"].includes(side) &&
    [origin, target].every((v) => Number.isFinite(v) && v >= 0 && v <= 180) &&
    (target - origin) * templates[exercise].sign >= 5
  );
}

export function compareTrial(sample, observed, reference=null) {
  if (!Number.isSafeInteger(observed) || observed < 0)
    throw Error("Enter a whole number of observed reps.");
  const cameraStart=sample.calibration?.angle ?? null;
  if (reference!==null && (![reference,cameraStart].every(n=>Number.isFinite(n) && n>=0 && n<=180)))
    throw Error("The reference needs a calibrated angle and a value from 0 to 180 degrees.");
  const { plan, detected, seconds, tracking, latencies, partial } = sample;
  const frames = tracking.frames;
  if (!frames || !(seconds > 0) || latencies.length !== frames)
    throw Error("No complete frame log. Repeat the trial.");
  const rejected = Object.values(tracking.excluded).reduce((a, b) => a + b, 0);
  const times = [...latencies].sort((a, b) => a - b);
  const mid = Math.floor(times.length / 2);
  return {
    exercise: plan.exercise,
    side: plan.side,
    origin: plan.origin,
    target: plan.target,
    observed,
    cameraStart,
    referenceStart:reference,
    startError:reference===null ? null : cameraStart-reference,
    detected,
    error: detected - observed,
    partial,
    seconds,
    frames,
    accepted: frames - rejected,
    excluded: { ...tracking.excluded },
    ...(tracking.posture ? {posture:{...tracking.posture},counterVersion:sample.counterVersion ?? (tracking.posture.extra==null?5:6)} : {}),
    interruptions: tracking.interruptions,
    processedFPS: frames / seconds,
    medianMs: (times[mid] + times[Math.floor((frames - 1) / 2)]) / 2,
    p95Ms: times[Math.ceil(0.95 * frames) - 1],
  };
}

export function scoreTrials(trials) {
  if (!trials.length) return null;
  const sum = (fn) => trials.reduce((s, t) => s + fn(t), 0);
  return {
    trials: trials.length,
    exact: sum((t) => Number(t.error === 0)),
    countMAE: sum((t) => Math.abs(t.error)) / trials.length,
    excess: sum((t) => Math.max(0, t.error)),
    shortfall: sum((t) => Math.max(0, -t.error)),
    coverage: sum((t) => t.accepted) / sum((t) => t.frames),
  };
}
