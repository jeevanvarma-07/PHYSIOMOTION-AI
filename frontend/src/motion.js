export const templates = {
  knee: {"name": "Seated knee extension", "area": "Knee", "cue": "From a chair, straighten the knee, then lower the foot.", "sign": 1, "joints": [23, 25, 27], "labels": "Hip · knee · ankle", "view": "Side", "position": "Seated", "need": "Straightening the knee"},
  elbow: {"name": "Seated elbow flexion", "area": "Elbow", "cue": "Keep your upper arm by your side. Bend the elbow and return.", "sign": -1, "joints": [11, 13, 15], "labels": "Shoulder · elbow · wrist", "view": "Side", "position": "Seated", "need": "Bending the elbow"},
  shoulder: {"name": "Shoulder abduction", "area": "Shoulder", "cue": "Raise the arm out to the side, then lower it.", "sign": 1, "joints": [23, 11, 13], "labels": "Hip · shoulder · elbow", "view": "Front", "position": "Standing", "need": "Reaching sideways"},
  elbowExtension: {"name": "Seated elbow extension", "area": "Elbow", "cue": "Begin with the elbow bent. Straighten the arm, then return.", "sign": 1, "joints": [11, 13, 15], "labels": "Shoulder · elbow · wrist", "view": "Side", "position": "Seated", "need": "Straightening the elbow"},
  kneeCurl: {"name": "Standing knee flexion", "area": "Knee", "cue": "Hold a stable support. Bend the knee to lift the heel behind you, then lower it.", "sign": -1, "joints": [23, 25, 27], "labels": "Hip · knee · ankle", "view": "Side", "position": "Supported", "need": "Bending the knee"},
  armLift: {"name": "Shoulder flexion", "area": "Shoulder", "cue": "Lift the arm forwards, then bring it back to your side.", "sign": 1, "joints": [23, 11, 13], "labels": "Hip · shoulder · elbow", "view": "Side", "position": "Standing", "need": "Reaching forward"},
  hipLift: {"name": "Standing hip flexion", "area": "Hip", "cue": "Hold a stable support. Lift one knee in front of you, then lower the foot.", "sign": -1, "joints": [11, 23, 25], "labels": "Shoulder · hip · knee", "view": "Side", "position": "Supported", "need": "Lifting the leg"},
  hipSide: {"name": "Standing hip abduction", "area": "Hip", "cue": "Hold a stable support. Move one leg out to the side, then return.", "sign": -1, "joints": [11, 23, 25], "labels": "Shoulder · hip · knee", "view": "Front", "position": "Supported", "need": "Moving the leg sideways"},
  squat: {"name": "Supported mini squat", "area": "Knee", "cue": "Hold a stable support. Bend both knees slightly, then return to standing.", "sign": -1, "joints": [23, 25, 27], "labels": "Hip · knee · ankle", "view": "Side", "position": "Supported", "need": "Bending the knee"},
  heelSlide: {"name": "Seated heel slide", "area": "Knee", "cue": "Slide the heel back under the chair, then slide it forward again.", "sign": -1, "joints": [23, 25, 27], "labels": "Hip · knee · ankle", "view": "Side", "position": "Seated", "need": "Bending the knee"},
  standUp: {"name": "Sit to stand", "area": "Knee", "cue": "From a stable chair, stand up and sit back down with control.", "sign": 1, "joints": [23, 25, 27], "labels": "Hip · knee · ankle", "view": "Side", "position": "Seated", "need": "Rising from a chair"},
  wallSlide: {"name": "Wall mini squat", "area": "Knee", "cue": "Keep your back against the wall. Slide down within your assigned range and rise.", "sign": -1, "joints": [23, 25, 27], "labels": "Hip · knee · ankle", "view": "Side", "position": "Wall", "need": "Bending the knee"},
  chairSquat: {"name": "Chair squat", "area": "Knee", "cue": "Reach the hips back toward a stable chair, then stand before sitting.", "sign": -1, "joints": [23, 25, 27], "labels": "Hip · knee · ankle", "view": "Side", "position": "Standing", "need": "Rising from a chair"},
  march: {"name": "Seated march", "area": "Hip", "cue": "Lift the assigned knee while sitting tall, then place the foot back down.", "sign": -1, "joints": [11, 23, 25], "labels": "Shoulder · hip · knee", "view": "Side", "position": "Seated", "need": "Lifting the leg"},
  hinge: {"name": "Standing hip hinge", "area": "Hip", "cue": "Move your hips back as your torso tips forward, then stand tall.", "sign": -1, "joints": [11, 23, 25], "labels": "Shoulder · hip · knee", "view": "Side", "position": "Standing", "need": "Bending at the hip"},
  sitHinge: {"name": "Seated hip hinge", "area": "Hip", "cue": "With both feet planted, lean forward from the hips and return upright.", "sign": -1, "joints": [11, 23, 25], "labels": "Shoulder · hip · knee", "view": "Side", "position": "Seated", "need": "Bending at the hip"},
  legLift: {"name": "Supported straight leg lift", "area": "Hip", "cue": "Hold a stable support. Lift the straight leg forward and lower it.", "sign": -1, "joints": [11, 23, 25], "labels": "Shoulder · hip · knee", "view": "Side", "position": "Supported", "need": "Lifting the leg"},
  seatedReach: {"name": "Seated forward arm raise", "area": "Shoulder", "cue": "Sit tall and lift the straight arm in front, then lower it.", "sign": 1, "joints": [23, 11, 13], "labels": "Hip · shoulder · elbow", "view": "Side", "position": "Seated", "need": "Reaching forward"},
  seatedSide: {"name": "Seated lateral arm raise", "area": "Shoulder", "cue": "From a chair, lift the straight arm out to the side and lower it.", "sign": 1, "joints": [23, 11, 13], "labels": "Hip · shoulder · elbow", "view": "Front", "position": "Seated", "need": "Reaching sideways"},
  backReach: {"name": "Standing shoulder extension", "area": "Shoulder", "cue": "Move the straight arm behind you without turning, then bring it back.", "sign": 1, "joints": [23, 11, 13], "labels": "Hip · shoulder · elbow", "view": "Side", "position": "Standing", "need": "Reaching behind"},
  bentReach: {"name": "Bent-arm forward raise", "area": "Shoulder", "cue": "Keep your elbow bent. Lift the upper arm forward and return.", "sign": 1, "joints": [23, 11, 13], "labels": "Hip · shoulder · elbow", "view": "Side", "position": "Standing", "need": "Reaching forward"},
  bentSide: {"name": "Bent-arm lateral raise", "area": "Shoulder", "cue": "Keep the elbow bent and lift it out to the side, then lower it.", "sign": 1, "joints": [23, 11, 13], "labels": "Hip · shoulder · elbow", "view": "Front", "position": "Standing", "need": "Reaching sideways"},
  wallWalk: {"name": "Forward wall walk", "area": "Shoulder", "cue": "Face the wall. Walk your fingers up to your assigned height and back down.", "sign": 1, "joints": [23, 11, 13], "labels": "Hip · shoulder · elbow", "view": "Side", "position": "Wall", "need": "Reaching overhead"},
  overhead: {"name": "Seated overhead reach", "area": "Shoulder", "cue": "Raise the straight arm forward toward the ceiling within the assigned range and return.", "sign": 1, "joints": [23, 11, 13], "labels": "Hip · shoulder · elbow", "view": "Side", "position": "Seated", "need": "Reaching overhead"},
  curl: {"name": "Standing elbow curl", "area": "Elbow", "cue": "Keep the upper arm still. Bend the elbow to lift the hand and lower it.", "sign": -1, "joints": [11, 13, 15], "labels": "Shoulder · elbow · wrist", "view": "Side", "position": "Standing", "need": "Bending the elbow"},
  straighten: {"name": "Standing elbow extension", "area": "Elbow", "cue": "Start with the elbow bent. Straighten it by your side and bend again.", "sign": 1, "joints": [11, 13, 15], "labels": "Shoulder · elbow · wrist", "view": "Side", "position": "Standing", "need": "Straightening the elbow"},
  highExtension: {"name": "Raised-arm elbow extension", "area": "Elbow", "cue": "Sit with the upper arm pointing forward. Straighten the elbow, then bend it again.", "sign": 1, "joints": [11, 13, 15], "labels": "Shoulder · elbow · wrist", "view": "Side", "position": "Seated", "need": "Straightening the elbow"},
  wallPress: {"name": "Wall push-up", "area": "Elbow", "cue": "With palms on the wall, bend both elbows to move toward it, then press back.", "sign": -1, "joints": [11, 13, 15], "labels": "Shoulder · elbow · wrist", "view": "Side", "position": "Wall", "need": "Pushing with the arms"},
  heelRaise: {"name": "Seated heel raise", "area": "Ankle", "cue": "Keep the front of the foot grounded. Lift the heel and lower it.", "sign": 1, "joints": [25, 27, 31], "labels": "Knee · ankle · toe", "view": "Side", "position": "Seated", "need": "Raising the heel"},
  toeRaise: {"name": "Seated toe raise", "area": "Ankle", "cue": "Keep the heel planted. Lift the front of the foot and lower it.", "sign": -1, "joints": [25, 27, 31], "labels": "Knee · ankle · toe", "view": "Side", "position": "Seated", "need": "Lifting the toes"},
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
  constructor(plan, counterVersion = 4) {
    this.counterVersion = counterVersion;
    this.plan = plan;
    this.sign = templates[plan.exercise].sign;
    this.events = [];
    this.partial = 0;
    this.lost = 0;
    this.reset();
  }
  reset() {
    if (this.rep) this.partial++;
    this.candidate = null;
    this.rep = null;
    this.recent = [];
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
    // Suppress isolated spikes at slow speeds. Skip the median on fast
    // transitions or sparse video. Keep the original samples in the window.
    let settled = false;
    if (this.counterVersion >= 4) {
      this.recent.push({raw, t});
      if (this.recent.length === 3) {
        const [a, b] = this.recent;
        this.recent.shift();
        const lo = Math.min(a.raw, b.raw, raw);
        const hi = Math.max(a.raw, b.raw, raw);
        if (t - a.t <= .15 && hi - lo <= 8) {
          raw = Math.max(Math.min(a.raw, b.raw), Math.min(raw, Math.max(a.raw, b.raw)));
          settled = hi - lo < 1e-9;
        }
      }
    }
    const prev = this.value;
    if (prev === null && this.last !== null) this.lost += gap;
    if (this.phase === "Tracking unavailable") this.phase = "Waiting for start";
    this.last = t;
    this.value =
      prev === null ? raw : prev + (raw - prev) * (1 - Math.exp(-gap / 0.06));
    // An exponential average can stay one floating-point step below
    // a boundary forever. Finish converging to a repeated observation.
    if (settled && Math.abs(raw - this.value) < .1) this.value = raw;
    if (this.counterVersion >= 4) {
      for (const limit of [this.plan.origin, this.plan.target])
        if (Math.abs(this.value - limit) < 1e-9) this.value = limit;
    }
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
        const event = {
          min: r.min,
          trunk: r.trunk,
          max: r.max,
          peak: r.peak,
          mean: Math.min(r.peak, r.path / (t - this.begin)),
          out: r.reached - this.begin,
          hold: r.returning - r.reached,
          back: t - r.returning,
          at: t,
        };
        // v5 and later commit only after the form check sees the final frame.
        if (this.counterVersion >= 5) this.candidate = event;
        else this.events.push(event);
        this.rep = null;
        this.phase = "Ready";
        this.start = this.value;
        this.startTilt = this.tilt;
        this.begin = t;
      }
    } else this.since = null;
  }
}
