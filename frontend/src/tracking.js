import { points, angle, templates } from "./motion.js";

export const reasons = {
  absent: "No person visible",
  crowd: "Multiple people visible",
  hidden: "Low joint visibility",
  outside: "Joint outside frame",
  short: "Joint spacing too small",
  jump: "Abrupt landmark change",
  gap: "Frame delay",
  recovering: "Rechecking tracking",
};
function visible(p) {
  return (
    p &&
    Number.isFinite(p.visibility) &&
    p.visibility >= 0.65 &&
    p.visibility <= 1 &&
    [p.x, p.y].every((n) => Number.isFinite(n) && n >= 0 && n <= 1)
  );
}

// Estimate the projected trunk axis from the same side in profile, or
// shoulder and hip midpoints in a frontal view. Never substitute zero.
export function torso(landmarks, plan, w, h) {
  const pair = (i) => {
    const a = landmarks[i],
      b = landmarks[i + 1];
    if (templates[plan.exercise].view !== "Front") return plan.side === "Left" ? a : b;
    if (!visible(a) || !visible(b)) return null;
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      visibility: Math.min(a.visibility, b.visibility),
    };
  };
  const shoulder = pair(11),
    hip = pair(23);
  if (!visible(shoulder) || !visible(hip)) return null;
  const dx = (shoulder.x - hip.x) * w,
    dy = (hip.y - shoulder.y) * h;
  if (dy <= 0 || Math.hypot(dx, dy) < Math.min(w, h) * 0.09) return null;
  return (Math.atan2(dx, dy) * 180) / Math.PI;
}

// Heuristics in image space. No patient video or landmarks leave memory.
export class TrackingGate {
  constructor(plan) {
    this.plan = plan;
    this.last = null;
    this.since = null;
  }
  read(poses, w, h, t) {
    const reject = (reason) => {
      this.last = null;
      this.since = null;
      return { value: null, reason, tilt: null };
    };
    if (!Number.isFinite(t) || t < 0 || !(w > 0 && h > 0)) return reject("gap");
    if (!poses?.length) return reject("absent");
    if (poses.length !== 1) return reject("crowd");
    const ps = points(poses[0], this.plan);
    if (
      ps.some(
        (p) =>
          !p ||
          !Number.isFinite(p.visibility) ||
          p.visibility < 0.65 ||
          p.visibility > 1,
      )
    )
      return reject("hidden");
    if (!ps.every(visible)) return reject("outside");
    const scale = Math.min(w, h);
    const dist = (a, b) => Math.hypot((a.x - b.x) * w, (a.y - b.y) * h) / scale;
    if (Math.min(dist(ps[0], ps[1]), dist(ps[1], ps[2])) < 0.045)
      return reject("short");
    const value = angle(ps, w, h);
    if (value === null) return reject("short");
    if (this.last) {
      const dt = t - this.last.t;
      if (dt <= 0 || dt > 0.35) return reject("gap");
      if (
        Math.abs(value - this.last.value) > 14 + dt * 550 ||
        ps.some((p, i) => dist(p, this.last.ps[i]) > 0.055 + dt * 2.3)
      )
        return reject("jump");
    }
    this.last = { ps: ps.map(({ x, y }) => ({ x, y })), value, t };
    this.since ??= t;
    if (t - this.since < 0.2)
      return { value: null, reason: "recovering", tilt: null };
    return { value, reason: null, tilt: torso(poses[0], this.plan, w, h) };
  }
}
export function trackingStats() {
  return { frames: 0, excluded: {}, interruptions: 0 };
}
export function recordFrame(stats, reason, previousBad) {
  stats.frames++;
  if (reason) {
    stats.excluded[reason] = (stats.excluded[reason] || 0) + 1;
    if (!previousBad) stats.interruptions++;
  }
  return Boolean(reason);
}
