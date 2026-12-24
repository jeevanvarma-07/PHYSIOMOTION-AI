import { angle } from "./motion.js";

// Projected segments, in MediaPipe left-side landmark order. The form check
// is independent of the primary angle used to count repetitions.
const thigh = { label: "Thigh movement", points: [23, 25], view: "hip and knee" };
const arm = { label: "Upper arm movement", points: [11, 13], view: "shoulder and elbow" };
const bend = { label: "Elbow bending", points: [11, 13, 15], view: "shoulder, elbow and wrist", decrease: true };
export const checks = {
  knee: thigh,
  kneeCurl: thigh,
  elbow: arm,
  elbowExtension: arm,
  armLift: bend,
  shoulder: bend,
  hipSide: { label: "Pelvic tilt", points: [23, 24], view: "both hips", bilateral: true },
  hipLift: { label: "Torso lean", points: [23, 11], view: "hip and shoulder" },
  squat: { label: "Foot tilt", points: [29, 31], view: "heel and toes" },
};

checks.heelSlide = checks.hipLift;
checks.standUp = checks.squat;
checks.wallSlide = checks.squat;
checks.chairSquat = checks.squat;
checks.march = checks.hipLift;
checks.hinge = checks.squat;
checks.sitHinge = checks.knee;
checks.legLift = checks.hipLift;
checks.seatedReach = checks.armLift;
checks.seatedSide = checks.shoulder;
checks.backReach = checks.armLift;
checks.bentReach = checks.hipLift;
checks.bentSide = checks.hipLift;
checks.wallWalk = checks.hipLift;
checks.overhead = checks.armLift;
checks.curl = checks.elbow;
checks.straighten = checks.elbow;
checks.highExtension = checks.elbow;
checks.wallPress = checks.squat;
checks.heelRaise = checks.hipLift;
checks.toeRaise = checks.knee;

// The software fallback is a camera tolerance, not a clinical target.
const corrections = {
  "Thigh movement": "Keep your thigh at its starting angle.",
  "Upper arm movement": "Keep your upper arm in its starting position.",
  "Elbow bending": "Check your elbow against its starting angle.",
  "Pelvic tilt": "Keep your hips at their starting tilt.",
  "Torso lean": "Match your starting torso angle.",
  "Foot tilt": "Check your foot against its starting angle.",
};
export const correction = plan => corrections[checks[plan.exercise].label];
export const postureStats = () => ({form:0, torso:0, unseen:0});
export const reviewLimit = plan => plan.formLimit ?? 15;

export function formPoints(plan, landmarks, rule = checks[plan.exercise]) {
  const offset = !rule.bilateral && plan.side === "Right" ? 1 : 0;
  return rule.points.map(i => landmarks[i + offset]);
}

export function formAngle(plan, landmarks, width, height, rule = checks[plan.exercise]) {
  if (!rule || !landmarks || !(width > 0 && height > 0)) return null;
  const ps = formPoints(plan, landmarks, rule);
  if (ps.some(p => !p || !Number.isFinite(p.visibility) || p.visibility < .75 ||
    p.visibility > 1 || ![p.x,p.y].every(v => Number.isFinite(v) && v >= .02 && v <= .98))) return null;
  if (rule.horizontal) return 100*ps[0].x*width/Math.min(width,height);
  for (let i = 1; i < ps.length; i++) {
    const dx = (ps[i].x - ps[i-1].x) * width;
    const dy = (ps[i].y - ps[i-1].y) * height;
    if (Math.hypot(dx, dy) < .05 * Math.min(width,height)) return null;
  }
  if (ps.length === 3) return angle(ps,width,height);
  return Math.atan2((ps[1].y-ps[0].y)*height, (ps[1].x-ps[0].x)*width)*180/Math.PI;
}
const delta = (value, start) => (value - start + 540) % 360 - 180;

// Input comes after Motion.sample. Never bridge a tracking break, pause or
// unobserved joint. Only attach numeric summaries to completed repetitions.
export class FormMonitor {
  constructor(plan, rule=checks[plan.exercise], field="formChange", limit=reviewLimit(plan)) {
    this.rule=rule;
    this.field=field;
    this.limit=limit;
    this.plan = plan;
    this.reset();
  }
  reset() {
    this.blocked = null;
    this.returnSamples = [];
    this.starts = [];
    this.previous = null;
    this.active = false;
    this.window = [];
    this.peak = null;
    this.reference = null;
  }
  sample(m, value, t, completed, stats) {
    if (m.counterVersion !== 5) return this.observe(m, value, t, completed);
    const candidate = m.candidate;
    const blocked = this.blocked;
    const active = candidate || m.rep;
    const returning = this.returnSamples;
    if (active && Number.isFinite(value) && m.sign*(m.value-this.plan.origin)<=0) {
      returning.push(value);
      if (returning.length > 5) returning.shift();
    } else returning.length = 0;
    const result = this.observe(m, value, t, Boolean(candidate));
    if (!active) {
      this.blocked = m.phase === "Ready" ? null : blocked;
      if (this.blocked) return {rejected:this.blocked};
      if (m.phase === "Ready" && (this.starts.length < 3 ||
          this.starts.some(v=>Math.abs(delta(v,this.starts[0]))>6) ||
          (this.plan.trunkLimit && m.tilt == null))) return {waiting:true};
      return null;
    }
    let reason = null;
    if (result.unavailable || (candidate && candidate.formChange == null) ||
        (this.plan.trunkLimit && active.trunk == null)) reason = "unseen";
    else if (result.flagged) reason = "form";
    else if (this.plan.trunkLimit && active.trunk > this.plan.trunkLimit) reason = "torso";
    if (reason) {
      if (candidate) m.partial++;
      m.reset();
      this.reset();
      this.blocked = reason;
      if (stats) stats[reason]++;
      return {...result, rejected:reason};
    }
    if (candidate) {
      m.events.push(candidate);
      m.candidate = null;
      this.starts = returning;
      this.previous = value;
    }
    return result;
  }
  difference(value,start) {
    return this.rule.horizontal ? value-start : delta(value,start);
  }
  stable() {
    return this.starts.length>=3 && this.starts.every(v=>
      Math.abs(this.difference(v,this.starts[0])) <= (this.rule.horizontal ? 2 : 6));
  }
  observe(m, value, t, completed) {
    if (m.value == null || (!m.rep && !completed && m.phase !== "Ready" && m.phase !== "Waiting for start")) {
      this.reset();
      return null;
    }
    // Reject a sudden swap of auxiliary landmarks independently of the rep gate.
    if (this.previous != null && Number.isFinite(value) &&
        Math.abs(this.difference(value,this.previous)) > (this.rule.horizontal ? 20 : 40)) value = null;
    this.previous = value;
    if (!m.rep && !completed) {
      if (this.active) this.reset();
      if (value == null) this.starts = [];
      else if (m.sign * (m.value - this.plan.origin) <= 0) {
        this.starts.push(value);
        if (this.starts.length > 5) this.starts.shift();
      }
      return null;
    }
    if (!this.active) {
      this.active = true;
      const first = this.starts[0];
      if (this.stable()) {
        this.reference = first + this.starts.reduce((sum,v) => sum+this.difference(v,first),0)/this.starts.length;
      }
    }
    if (!Number.isFinite(value) || (this.window.length &&
        (t <= this.window.at(-1).t || t - this.window.at(-1).t > .35))) this.reference = null;
    let current = null;
    if (this.reference != null) {
      const change = this.rule.decrease
        ? Math.max(0,this.reference - value) : this.difference(value,this.reference);
      this.window.push({t, change});
      while (this.window.length > 1 && t - this.window[1].t >= .25) this.window.shift();
      if (this.window.length >= 3 && t - this.window[0].t >= .25) {
        // Largest change maintained in one direction across the entire window.
        current = Math.max(0, Math.min(...this.window.map(r => r.change)),
          Math.min(...this.window.map(r => -r.change)));
        this.peak = Math.max(this.peak ?? 0,current);
      }
    }
    const result = { unavailable: this.reference == null, flagged: current != null && current > this.limit };
    if (completed) {
      const event = m.candidate ?? m.events.at(-1);
      event[this.field] = result.unavailable ? null : this.peak;
      this.reset();
      return m.candidate ? result : null;
    }
    return result;
  }
}
