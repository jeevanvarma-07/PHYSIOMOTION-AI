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

// Canvas only. Work in pixels so portrait and landscape use the same gain.
// Retire each hidden point immediately and never blend across a lost pose.
export class SkeletonFilter {
  read(lm, w, h, t, reason) {
    const dt = t - this.time;
    const previous = this.width === w && this.height === h && dt > 0 && dt <= .15 &&
      (!reason || reason === "hidden") ? this.drawn : null;
    this.time = t;
    this.width = w;
    this.height = h;
    this.drawn = lm?.map((p, i) => {
      if (!visible(p)) return null;
      const q = previous?.[i];
      if (!q) return p;
      const distance = Math.hypot((p.x-q.x)*w, (p.y-q.y)*h) / Math.min(w,h);
      if (distance >= .06) return p;
      // Faster changes catch up immediately. Small deviations settle over ~70 ms.
      const gain = 1 - Math.exp(-dt / .07) * (1 - distance / .06) ** 2;
      return { ...p, x: q.x + gain * (p.x-q.x), y: q.y + gain * (p.y-q.y) };
    });
    return this.drawn;
  }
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
  read(poses, w, h, t, motion = null) {
    const pending = this.pending;
    this.pending = false;
    const reject = (reason) => {
      this.last = null;
      this.since = null;
      return { value: null, reason, tilt: null };
    };
    if (!Number.isFinite(t) || t < 0 || !(w > 0 && h > 0)) return reject("gap");
    if (!poses?.length) return reject("absent");
    if (poses.length !== 1) return reject("crowd");
    const ps = points(poses[0], this.plan);
    // Preserve a mid-flight rep for one low-confidence frame only. Two
    // visible anchors must stay in place. No angle comes from this frame.
    const last = this.last;
    const inside = value => Number.isFinite(value) &&
      value > Math.min(this.plan.origin, this.plan.target) + 2 &&
      value < Math.max(this.plan.origin, this.plan.target) - 2;
    const moving = motion?.rep && ["Moving", "Returning"].includes(motion.phase);
    if (!pending && moving && last && inside(last.value) && inside(motion.value)
        && t > last.t && t - last.t < .12 && last.w === w && last.h === h
        && ps.every(p => p && [p.x,p.y,p.visibility].every(n => Number.isFinite(n) && n>=0 && n<=1))
        && ps.filter(visible).length === 2
        && ps.every((p,i) => !visible(p) || Math.hypot((p.x-last.ps[i].x)*w,
          (p.y-last.ps[i].y)*h) <= .08*Math.min(w,h))) {
      this.pending = true;
      return {value:null, reason:"hidden", tilt:null, deferred:true};
    }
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
      if (dt <= 0 || dt > 0.35 || this.last.w !== w || this.last.h !== h)
        return reject("gap");
      if (pending && (!moving || dt > .12 || !inside(value) ||
          Math.abs(value-last.value)>18 || ps.some((p,i)=>dist(p,last.ps[i])>.1)))
        return reject("recovering");
      if (
        Math.abs(value - this.last.value) > 14 + dt * 550 ||
        ps.some((p, i) => dist(p, this.last.ps[i]) > 0.055 + dt * 2.3)
      )
        return reject("jump");
    }
    this.last = { ps: ps.map(({ x, y }) => ({ x, y })), value, t, w, h };
    this.since ??= t;
    if (t - this.since < 0.2)
      return { value: null, reason: "recovering", tilt: null };
    return { value, reason: null, tilt: torso(poses[0], this.plan, w, h) };

  }
}
export function sampleTracked(motion, frame, time) {
  if (frame.deferred) {
    // No scoring while visibility is uncertain. Auxiliary measurements
    // spanning this interruption cannot be verified.
    motion.rep.trunk = null;
    motion.recent = [];
    return;
  }
  // A recovered interval already belongs to the rep duration. Its hidden
  // frame is excluded in tracking stats. Only resets add stopped time.
  motion.sample(frame.value, time, frame.tilt);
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
