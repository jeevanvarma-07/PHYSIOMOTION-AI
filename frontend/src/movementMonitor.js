import { FormMonitor, checks, formAngle, reviewLimit } from "./formCheck.js";
import { points, templates } from "./motion.js";

const torso = checks.hipLift;
const knee = {points:[23,25,27], label:"Knee angle", view:"hip, knee and ankle"};
const shin = {points:[25,27], label:"Shin tilt", view:"knee and ankle"};
const ankle = {points:[27], label:"Ankle shift", view:"ankle", horizontal:true};
const hip = {points:[23], label:"Hip shift", view:"hip", horizontal:true};
const wrist = {points:[15], label:"Wrist drift", view:"wrist", horizontal:true};
const elbow = {points:[11,13,15], label:"Elbow angle", view:"shoulder, elbow and wrist"};
const alignment = {points:[11,23,27], label:"Hip alignment", view:"shoulder, hip and ankle"};

// These checks run alongside the existing form rules. A hinge deliberately
// permits torso motion. Fixed-camera drift uses % of the short image edge.
export const secondChecks = {
  knee:torso, kneeCurl:torso, heelSlide:checks.knee, squat:ankle,
  standUp:ankle, chairSquat:ankle, wallSlide:ankle,
  hipLift:hip, hipSide:torso, march:hip, hinge:knee, sitHinge:checks.squat, legLift:knee,
  shoulder:torso, armLift:torso, seatedReach:torso, seatedSide:torso,
  backReach:torso, bentReach:elbow, bentSide:elbow, wallWalk:wrist, overhead:torso,
  elbow:torso, elbowExtension:torso, curl:torso, straighten:torso, highExtension:torso,
  wallPress:alignment, heelRaise:shin, toeRaise:shin,
};
export const secondUnit = plan => secondChecks[plan.exercise].horizontal ? "%" : "°";
export const secondLimit = plan => secondChecks[plan.exercise].horizontal ? 5 : reviewLimit(plan);
export const dualStats = () => ({form:0, extra:0, both:0, movement:0, torso:0, unseen:0});

const rise = new Set(["standUp","squat","chairSquat","wallSlide"]);
const hinge = new Set(["sitHinge","hinge"]);
const wrap = degrees => (degrees+540)%360-180;

export function movementLabel(plan) {
  const id=plan.exercise;
  if (rise.has(id)) return id==="standUp" ? "Hip rise" : "Hip descent";
  if (id==="wallPress") return "Shoulder travel toward the hands";
  if (hinge.has(id)) return "Torso movement";
  return ({25:"Lower leg movement",23:"Thigh movement",11:"Upper arm movement",
    13:"Forearm movement",27:"Foot movement"})[templates[id].joints[1]];
}

export function readChecks(plan,lm,w,h) {
  const rule=secondChecks[plan.exercise];
  const [a,b,c]=points(lm,plan);
  const first=formAngle(plan,lm,w,h);
  const extra=formAngle(plan,lm,w,h,rule);
  if (!a || !b || !c) return {first,extra,travel:null};
  const id=plan.exercise;
  let travel;
  if (rise.has(id)) travel=a.y*h;
  else if (id==="wallPress") travel=Math.abs(a.x-c.x)*w;
  else {
    const tip=hinge.has(id)?a:c;
    travel=Math.atan2((tip.y-b.y)*h,(tip.x-b.x)*w)*180/Math.PI;
  }
  return {first,extra,travel,scale:Math.hypot((b.x-c.x)*w,(b.y-c.y)*h)};
}

// Look for motion of the intended segment during the target hold. A proximal
// segment alone can otherwise create the full prescribed joint excursion.
function excursion(plan, start, current) {
  const id=plan.exercise;
  if (rise.has(id)) return (current.travel-start.travel)*(id==="standUp"?-1:1)/start.scale;
  if (id==="wallPress") return (start.travel-current.travel)/start.scale;
  return Math.abs(wrap(current.travel-start.travel));
}

function median(values) {
  const sorted=[...values].sort((a,b)=>a-b);
  return sorted[Math.floor(sorted.length/2)];
}

export function driftIssue(plan,profile,readings) {
  if (!profile) return "Pause and repeat the camera check.";
  const diff=readings.extra-profile.extra;
  if (Math.abs(wrap(readings.first-profile.first))>reviewLimit(plan) ||
      Math.abs(secondChecks[plan.exercise].horizontal?diff:wrap(diff))>secondLimit(plan))
    return "Your start has changed. Check the guide or pause to recalibrate.";
  return null;
}

export class MovementMonitor {
  constructor(plan) {
    this.plan=plan;
    this.first=new FormMonitor(plan);
    this.extra=new FormMonitor(plan,secondChecks[plan.exercise],"extraChange",secondLimit(plan));
    this.reset();
  }
  reset() {
    this.first.reset();
    this.extra.reset();
    this.turns=[];
    this.opposite=0;
    this.targetTravel=null;
    this.start=null;
    this.hold=[];
    this.blocked=null;
    this.returns=[];
  }
  sample(m, readings, t, stats) {
    const {first,extra}=readings;
    const calibrated=m.counterVersion===7;
    const candidate=m.candidate, active=candidate || m.rep;
    const atStart=m.value!=null && m.sign*(m.value-this.plan.origin)<=0;
    const a=this.first.observe(m,first,t,!!candidate);
    const b=this.extra.observe(m,extra,t,!!candidate);
    if (!active) {
      this.turns=[];
      this.opposite=0;
      this.targetTravel=null;
      this.hold=[];
      this.returns=[];
      if (m.value==null || m.phase==="Incomplete") this.start=null;
      if (atStart) {
        if (calibrated && (!this.blocked || m.phase==="Ready")) {
          const issue=readings.startIssue || driftIssue(this.plan,this.profile,readings);
          if (issue) {
            m.reset();
            this.reset();
            return {startIssue:issue};
          }
        }
        this.start=readings;
      }
      if (m.phase==="Ready") {
        this.blocked=null;
        if (!this.first.stable() || !this.extra.stable() || (this.plan.trunkLimit && m.tilt==null))
          return {waiting:true, missing:!this.first.stable()?"first":!this.extra.stable()?"extra":"torso"};
      }
      return this.blocked;
    }
    let missing = a.unavailable || (candidate && candidate.formChange==null) ? "first"
      : b.unavailable || (candidate && candidate.extraChange==null) ? "extra"
      : this.plan.trunkLimit && active.trunk==null ? "torso" : null;
    let reason = missing || !Number.isFinite(this.start?.travel) ? "unseen"
      : a.flagged && b.flagged ? "both" : a.flagged ? "form" : b.flagged ? "extra"
      : this.plan.trunkLimit && active.trunk>this.plan.trunkLimit ? "torso" : null;
    if (!reason && calibrated && this.profile?.sign && !candidate && !this.targetTravel) {
      const dir=readings.direction;
      const turn=dir && dir.sign===this.profile.sign
        ? wrap(dir.bearing-this.profile.bearing)*this.profile.sign : null;
      this.opposite=turn!=null && turn < -4 ? this.opposite+1 : 0;
      if (this.opposite>=3) reason="movement";
      if (m.phase==="Moving") this.turns=[];
      else if (m.phase==="Holding" || m.phase==="Target reached") {
        this.turns.push(turn);
        if (this.turns.length>5) this.turns.shift();
        if (m.phase==="Target reached") {
          if (this.turns.filter(Number.isFinite).length<=this.turns.length/2) {
            reason="unseen";
            missing="direction";
          }
          else if (this.turns.filter(v=>v>2).length<=this.turns.length/2) reason="movement";
        }
      }
    }
    if (!reason && !candidate) {
      if (m.phase==="Moving") this.hold=[];
      if (m.phase==="Holding" || m.phase==="Target reached") {
        this.hold.push(excursion(this.plan,this.start,readings));
        if (this.hold.length>5) this.hold.shift();
        if (m.phase==="Target reached" && this.targetTravel==null) {
          const linear=rise.has(this.plan.exercise) || this.plan.exercise==="wallPress";
          const minimum=linear ? .03 : .35*Math.abs(this.plan.target-this.plan.origin);
          if (this.hold.filter(v=>v>=minimum).length<=this.hold.length/2) reason="movement";
          else this.targetTravel=median(this.hold);
        }
      }
    }
    // The joint angle can return through a different segment. Require the
    // observed mover to recover at least 35% of its own target displacement.
    if (candidate && !reason) {
      const end=[...this.returns,readings].slice(-5);
      const residual=end.map(r=>Math.abs(excursion(this.plan,this.start,r)));
      if (this.targetTravel==null || !(median(residual)<=.65*this.targetTravel)) reason="movement";
    }
    if (reason) {
      if (candidate) m.partial++;
      m.reset();
      this.reset();
      stats[reason]++;
      this.blocked={rejected:reason,missing};
      return this.blocked;
    }
    if (atStart) {
      this.returns.push(readings);
      if (this.returns.length>5) this.returns.shift();
    } else this.returns=[];
    if (candidate) {
      this.turns=[];
      this.opposite=0;
      this.targetTravel=null;
      m.events.push(candidate);
      m.candidate=null;
      this.first.starts=this.returns.map(r=>r.first);
      this.extra.starts=this.returns.map(r=>r.extra);
      this.first.previous=first;
      this.extra.previous=extra;
      this.start=readings;
      this.returns=[];
      this.hold=[];
    }
    return null;
  }
}
