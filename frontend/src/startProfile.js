import { templates, points, angle } from "./motion.js";
import { secondChecks } from "./movementMonitor.js";

const forward = new Set(["armLift","bentReach","seatedReach","overhead","wallWalk","legLift","hipLift","march"]);
const lateral = new Set(["shoulder","bentSide","seatedSide","hipSide"]);
const bent = new Set(["bentReach","bentSide"]);
const straight = new Set(["armLift","seatedReach","overhead","backReach","shoulder","seatedSide"]);
const down = new Set(["elbow","elbowExtension","curl","straighten"]);
export const needsFacing = id => forward.has(id) || id==="backReach";
const wrap = x => (x+540)%360-180;
const median = xs => [...xs].sort((a,b)=>a-b)[Math.floor(xs.length/2)];
const clear = p => p && p.visibility>=.75 && p.visibility<=1 &&
  [p.x,p.y].every(n=>Number.isFinite(n) && n>=.02 && n<=.98);

// Reject clear mismatches only. A projected thigh cannot prove chair contact,
// and a front view cannot reliably separate sitting from standing.
export function startIssue(plan,lm,w,h) {
  const id=plan.exercise, template=templates[id], side=Number(plan.side==="Right");
  const joint=i=>lm?.[i+side];
  const axis=(a,b)=>{
    if (!clear(a) || !clear(b)) return null;
    const x=(b.x-a.x)*w, y=(b.y-a.y)*h;
    if (Math.hypot(x,y)<.05*Math.min(w,h)) return null;
    return Math.abs(Math.atan2(Math.abs(y),Math.abs(x))*180/Math.PI);
  };
  if (template.view==="Side") {
    const thigh=axis(joint(23),joint(25));
    const seated=template.position==="Seated";
    if (thigh==null) return "Show your hip and knee from the side.";
    if (seated && thigh>55) return "Check the seated starting position against the guide.";
    if (!seated && thigh<35) return "Check the upright starting position against the guide.";
  }
  if (bent.has(id) || straight.has(id)) {
    const arm=[11,13,15].map(joint);
    const elbow=arm.every(clear) ? angle(arm,w,h) : null;
    if (elbow==null) return "Show your shoulder, elbow and wrist.";
    if (bent.has(id) && elbow>150) return "This exercise starts with a bent elbow. Check the guide.";
    if (straight.has(id) && elbow<130) return "Check the straight-arm start shown in the guide.";
  }
  if (down.has(id) || id==="highExtension") {
    const tilt=axis(joint(11),joint(13));
    if (tilt==null) return "Show your shoulder and elbow.";
    if (id==="highExtension" ? tilt>50 : tilt<40 || joint(13).y<=joint(11).y)
      return id==="highExtension" ? "Check the raised upper-arm start." : "Check the upper arm position by your side.";
  }
  if (id==="legLift") {
    const knee=angle([23,25,27].map(joint),w,h);
    if (knee==null || knee<135) return "Check the straight-leg start and keep the ankle visible.";
  }
  return null;
}

// Screen coordinates avoid assuming which camera or mirror mode is active.
export function direction(plan,lm,w,h,facing) {
  const id=plan.exercise;
  if (!lateral.has(id) && !needsFacing(id)) return {sign:0};
  let sign=facing;
  if (lateral.has(id)) {
    const [a,b]=plan.side==="Right"?[24,23]:[23,24];
    if (!clear(lm?.[a]) || !clear(lm?.[b]) ||
        Math.abs(lm[a].x-lm[b].x)*w<.06*Math.min(w,h)) return null;
    sign=Math.sign(lm[a].x-lm[b].x);
  }
  const [,pivot,tip]=points(lm,plan);
  if (!clear(pivot) || !clear(tip) || ![1,-1].includes(sign)) return null;
  const x=(tip.x-pivot.x)*w, y=(tip.y-pivot.y)*h;
  if (Math.hypot(x,y)<.05*Math.min(w,h)) return null;
  return {sign:id==="backReach"?-sign:sign,bearing:Math.atan2(x,y)*180/Math.PI};
}

export class StartProfile {
  samples=[];
  reset(){ this.samples=[]; }
  read(plan,readings,dir,issue,ms) {
    const {first,extra}=readings;
    if (issue || !dir || !Number.isFinite(first) || !Number.isFinite(extra)) {
      this.reset();
      return {issue:issue || (!dir ? "Check the preview direction and keep both hips in view." : "Show both posture checks.")};
    }
    const prev=this.samples.at(-1);
    if (prev && (ms<=prev.ms || ms-prev.ms>350 || prev.sign!==dir.sign)) this.reset();
    this.samples.push({first,extra,ms,...dir});
    this.samples=this.samples.filter(s=>ms-s.ms<=750);
    const a=this.samples[0], horizontal=secondChecks[plan.exercise].horizontal;
    const ds=this.samples.map(s=>wrap(s.first-a.first));
    const es=this.samples.map(s=>horizontal?s.extra-a.extra:wrap(s.extra-a.extra));
    if (this.samples.length<4 || ms-a.ms<350 ||
        Math.max(...ds)-Math.min(...ds)>6 || Math.max(...es)-Math.min(...es)>(horizontal?2:6))
      return {issue:"Hold the starting position while both checks settle."};
    return {profile:{first:a.first+median(ds),extra:a.extra+median(es),sign:a.sign,
      bearing:a.sign?a.bearing+median(this.samples.map(s=>wrap(s.bearing-a.bearing))):0}};
  }
}
