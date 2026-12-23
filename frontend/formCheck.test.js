import test from "node:test";
import assert from "node:assert/strict";
import { Motion, templates } from "./src/motion.js";
import { FormMonitor, checks, formAngle } from "./src/formCheck.js";
import { liveCue } from "./src/liveCue.js";

// Independent landmark IDs. A bend moves the wrist toward the upper arm.
// Other signals rotate the observed segment in the camera plane.
const geometry = {
  heelSlide:[23,11],
  standUp:[29,31],
  wallSlide:[29,31],
  chairSquat:[29,31],
  march:[23,11],
  hinge:[29,31],
  sitHinge:[23,25],
  legLift:[23,11],
  seatedReach:[11,13,15],
  seatedSide:[11,13,15],
  backReach:[11,13,15],
  bentReach:[23,11],
  bentSide:[23,11],
  wallWalk:[23,11],
  overhead:[11,13,15],
  curl:[11,13],
  straighten:[11,13],
  highExtension:[11,13],
  wallPress:[29,31],
  heelRaise:[23,11],
  toeRaise:[23,25],
  knee:[23,25], kneeCurl:[23,25], elbow:[11,13], elbowExtension:[11,13],
  shoulder:[11,13,15], armLift:[11,13,15], hipLift:[23,11],
  hipSide:[23,24], squat:[29,31],
};
function read(plan, degrees, hidden=false, w=800,h=480) {
  const ids = geometry[plan.exercise].map(i => i + (plan.side==="Right" && plan.exercise!=="hipSide" ? 1:0));
  const lm = [];
  const p = (x,y) => ({x:.5+x/w, y:.5+y/h, visibility:.99});
  if (ids.length===3) lm[ids.shift()] = p(-80,0);
  lm[ids[0]]=p(0,0);
  const r=degrees*Math.PI/180;
  lm[ids[1]]=p(80*Math.cos(r),80*Math.sin(r));
  if (hidden) lm[ids[1]].visibility=.4;
  return formAngle(plan,lm,w,h);
}
function simulate(plan, scenario) {
  const m=new Motion(plan), observer=new FormMonitor(plan);
  let alert=false, unknown=false;
  for (let i=0;i<55;i++) {
    const active=i>=14 && i<38;
    const change=active && (scenario!=="brief" || i===20) ? (scenario==="jump" ? 75 : 24):0;
    const value=read(plan,scenario==="steady"?0:change, scenario==="hidden" && i===15);
    const n=m.events.length;
    const raw=active?135:30;
    m.sample(m.sign>0?raw:180-raw,i/25);
    const status=observer.sample(m,value,i/25,m.events.length>n);
    const cue=liveCue(m,null,status);
    if (cue.title===checks[plan.exercise].label) alert=true;
    if (cue.title==="Form check unavailable") unknown=true;
  }
  assert.equal(m.events.length,1);
  return {alert,unknown,peak:m.events[0].formChange};
}
for (const exercise of Object.keys(templates)) {
  test(exercise+" detects persistent changes on both sides without altering rep counts",()=>{
    for (const side of ["Left","Right"]) {
      const plus=templates[exercise].sign>0;
      const plan={exercise,side,origin:plus?40:140,target:plus?120:60,reps:1,sets:1};
      const flagged=simulate(plan,"sustained");
      assert.equal(flagged.alert,true);
      assert.ok(Math.abs(flagged.peak-24)<.01);
      assert.equal(simulate(plan,"steady").alert,false);
      assert.equal(simulate(plan,"brief").alert,false);
      assert.deepEqual(simulate(plan,"jump"),{alert:false,unknown:true,peak:null});
      assert.deepEqual(simulate(plan,"hidden"),{alert:false,unknown:true,peak:null});
      assert.equal(simulate({...plan,formLimit:30},"sustained").alert,false);
      assert.ok(Math.abs(read(plan,24,false,400,800)-read(plan,24))<.01);
    }
  });
}
test("short or cropped foot segments cannot establish a baseline",()=>{
  const lm=[];
  lm[29]={x:.2,y:.5,visibility:1};
  lm[31]={x:.21,y:.5,visibility:1};
  assert.equal(formAngle({exercise:"squat"},lm,640,480),null);
  lm[31].x=.99;
  assert.equal(formAngle({exercise:"squat"},lm,640,480),null);
});
