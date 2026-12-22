export const templates = {
  "knee": {
    "name": "Seated knee extension",
    "area": "Knee",
    "cue": "From a chair, straighten the knee, then lower the foot.",
    "sign": 1,
    "joints": [
      23,
      25,
      27
    ],
    "labels": "Hip · knee · ankle",
    "view": "Side"
  },
  "elbow": {
    "name": "Seated elbow flexion",
    "area": "Elbow",
    "cue": "Keep your upper arm by your side. Bend the elbow and return.",
    "sign": -1,
    "joints": [
      11,
      13,
      15
    ],
    "labels": "Shoulder · elbow · wrist",
    "view": "Side"
  },
  "shoulder": {
    "name": "Shoulder abduction",
    "area": "Shoulder",
    "cue": "Raise the arm out to the side, then lower it.",
    "sign": 1,
    "joints": [
      23,
      11,
      13
    ],
    "labels": "Hip · shoulder · elbow",
    "view": "Front"
  },
  "elbowExtension": {
    "name": "Seated elbow extension",
    "area": "Elbow",
    "cue": "Begin with the elbow bent. Straighten the arm, then return.",
    "sign": 1,
    "joints": [
      11,
      13,
      15
    ],
    "labels": "Shoulder · elbow · wrist",
    "view": "Side"
  },
  "kneeCurl": {
    "name": "Standing knee flexion",
    "area": "Knee",
    "cue": "Hold a stable support. Bend the knee to lift the heel behind you, then lower it.",
    "sign": -1,
    "joints": [
      23,
      25,
      27
    ],
    "labels": "Hip · knee · ankle",
    "view": "Side"
  },
  "armLift": {
    "name": "Shoulder flexion",
    "area": "Shoulder",
    "cue": "Lift the arm forwards, then bring it back to your side.",
    "sign": 1,
    "joints": [
      23,
      11,
      13
    ],
    "labels": "Hip · shoulder · elbow",
    "view": "Side"
  },
  "hipLift": {
    "name": "Standing hip flexion",
    "area": "Hip",
    "cue": "Hold a stable support. Lift one knee in front of you, then lower the foot.",
    "sign": -1,
    "joints": [
      11,
      23,
      25
    ],
    "labels": "Shoulder · hip · knee",
    "view": "Side"
  },
  "hipSide": {
    "name": "Standing hip abduction",
    "area": "Hip",
    "cue": "Hold a stable support. Move one leg out to the side, then return.",
    "sign": -1,
    "joints": [
      11,
      23,
      25
    ],
    "labels": "Shoulder · hip · knee",
    "view": "Front"
  },
  "squat": {
    "name": "Supported mini squat",
    "area": "Knee",
    "cue": "Hold a stable support. Bend both knees slightly, then return to standing.",
    "sign": -1,
    "joints": [
      23,
      25,
      27
    ],
    "labels": "Hip · knee · ankle",
    "view": "Side"
  }
};
export function points(landmarks, plan) {
  return templates[plan.exercise].joints.map(
    (i) => landmarks?.[i + Number(plan.side === "Right")],
  );
}
export function angle(ps, w, h) {
  if (
    !(w > 0 && h > 0) ||
    ps.length !== 3 ||
    !ps.every(
      (p) =>
        p &&
        [p.x, p.y, p.visibility].every(
          (n) => Number.isFinite(n) && n >= 0 && n <= 1,
        ) &&
        p.visibility >= 0.65,
    )
  )
    return null;
  const [a, b, c] = ps;
  const vec = (p) => [(p.x - b.x) * w, (p.y - b.y) * h];
  const u = vec(a),
    v = vec(c),
    den = Math.hypot(...u) * Math.hypot(...v);
  if (!Number.isFinite(den) || den < 1e-6) return null;
  return (
    (Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / den))) *
      180) /
    Math.PI
  );
}

// All timestamps are seconds on the active session clock.
export class Motion {
  constructor(plan) {
    this.plan = plan;
    this.sign = templates[plan.exercise].sign;
    this.events = [];
    this.partial = 0;
    this.lost = 0;
    this.reset();
  }
  reset() {
    if (this.rep) this.partial++;
    this.rep = null;
    this.last = null;
    this.value = null;
    this.speed = null;
    this.phase = "Waiting for start";
    this.tilt = null;
    this.startTilt = null;
    this.since = null;
  }
  sample(raw, t, tilt = null) {
    if (
      !Number.isFinite(t) ||
      t < 0 ||
      (t <= this.last && this.last !== null)
    ) {
      this.reset();
      return;
    }
    const gap = this.last === null ? 0 : t - this.last;
    if (!Number.isFinite(raw) || raw < 0 || raw > 180 || gap > 0.35) {
      this.lost += gap;
      this.reset();
      this.last = t;
      this.phase = "Tracking unavailable";
      return;
    }
    const prev = this.value;
    if (prev === null && this.last !== null) this.lost += gap;
    if (this.phase === "Tracking unavailable") this.phase = "Waiting for start";
    this.last = t;
    this.value =
      prev === null ? raw : prev + (raw - prev) * (1 - Math.exp(-gap / 0.06));
    this.speed = prev === null ? null : (this.value - prev) / gap;
    this.tilt = Number.isFinite(tilt)
      ? this.tilt === null
        ? tilt
        : this.tilt + (tilt - this.tilt) * (1 - Math.exp(-gap / 0.1))
      : null;
    const { origin, target, hold, reps, sets } = this.plan;
    if (this.events.length >= reps * sets) {
      this.phase = "Target count reached";
      return;
    }
    const atStart = this.sign * (this.value - origin) <= 0;
    const atGoal = this.sign * (this.value - target) >= 0;
    if (!this.rep) {
      if (atStart) {
        this.since ??= t;
        if (t - this.since >= 0.12) this.phase = "Ready";
        this.start = this.value;
        this.startTilt = this.tilt;
        this.begin = t;
      } else if (this.phase === "Ready") {
        if (this.sign * (this.value - origin) < 2) return;
        this.rep = {
          min: this.start,
          max: this.start,
          peak: 0,
          path: 0,
          trunk: this.startTilt === null ? null : 0,
        };
        this.phase = "Moving";
        this.since = null;
      } else this.since = null;
      if (!this.rep) return;
    }
    const r = this.rep;
    if (this.tilt === null) r.trunk = null;
    if (r.trunk !== null)
      r.trunk = Math.max(r.trunk, Math.abs(this.tilt - this.startTilt));
    r.min = Math.min(r.min, this.value);
    r.max = Math.max(r.max, this.value);
    r.path += Math.abs(this.value - prev);
    r.peak = Math.max(r.peak, Math.abs(this.speed));
    if (!r.reached) {
      if (atGoal) {
        this.since ??= t;
        this.phase = "Holding";
        if (t - this.since >= Math.max(0.1, hold || 0)) {
          r.reached = this.since;
          this.phase = "Target reached";
          this.since = null;
        }
      } else {
        this.since = null;
        this.phase = "Moving";
        if (atStart) {
          this.partial++;
          this.rep = null;
          this.phase = "Incomplete";
        }
      }
      return;
    }
    if (this.sign * (target - this.value) >= 2 && !r.returning) {
      r.returning = t;
      this.phase = "Returning";
    }
    if (atStart) {
      this.since ??= t;
      if (t - this.since >= 0.12) {
        this.events.push({
          min: r.min,
          trunk: r.trunk,
          max: r.max,
          peak: r.peak,
          mean: Math.min(r.peak, r.path / (t - this.begin)),
          out: r.reached - this.begin,
          hold: r.returning - r.reached,
          back: t - r.returning,
          at: t,
        });
        this.rep = null;
        this.phase = "Ready";
        this.start = this.value;
        this.startTilt = this.tilt;
        this.begin = t;
      }
    } else this.since = null;
  }
}
