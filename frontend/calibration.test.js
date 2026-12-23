import test from "node:test";
import assert from "node:assert/strict";
import { Calibration,framingHint,scaleHint,viewHint } from "./src/calibration.js";
import { templates,points } from "./src/motion.js";
import { exerciseChecks,vectors,sweep,byExercise } from "./src/exerciseValidation.js";
import { compareTrial } from "./src/trialStats.js";
import { TrackingGate } from "./src/tracking.js";

test("independent sweep vectors cover every movement and both sides",()=>{
  assert.deepEqual(Object.keys(vectors).sort(),Object.keys(templates).sort());
  for(const row of exerciseChecks()){
    assert.equal(row.cases,12);
    assert.equal(row.passed,12,row.exercise);
  }
});
test("all exercises calibrate in both orientations without changing targets",()=>{
  for(const exercise of Object.keys(vectors)) for(const side of ["Left","Right"])
    for(const [w,h] of [[480,640],[640,480]]){
      const {plan,frames}=sweep(exercise,side,w,h,"complete");
      const original={...plan};
      const gate=new TrackingGate(plan), check=new Calibration();
      let view;
      for (const {poses,time} of frames.slice(0,25)) {
        view=check.read(plan,points(poses[0],plan),gate.read(poses,w,h,time),w,h,time*1000);
      }
      assert.equal(view.baseline.angle,vectors[exercise][1],exercise);
      assert.equal(view.outsideStart,false);
      assert.deepEqual(plan,original);
    }
});
const plan={exercise:"knee",origin:40,target:120};
const ps=[.2,.4,.6].map(x=>({x,y:.5,visibility:1}));
test("translation, edges, gaps and loss of confidence invalidate personal calibration",()=>{
  for(const problem of ["translation","edge","gap","hidden","rotation"]) {
    const check=new Calibration();
    let view;
    for(let i=0;i<=8;i++) view=check.read(plan,ps,{value:i===5?33:30},640,480,i*100);
    assert.equal(view.baseline.angle,30);
    assert.equal(view.baseline.spread,3);
    const bad=structuredClone(ps);
    if(problem==="translation") for(const p of bad) p.x+=.08;
    if(problem==="edge") bad[0].x=.03;
    if(problem==="hidden") bad[0].visibility=.2;
    const after=check.read(plan,bad,{value:30},problem==="rotation"?480:640,480,problem==="gap"?1300:900);
    assert.equal(after.progress,0);
    assert.equal(after.baseline,undefined);
  }
});
test("camera prompts identify edge, direction and scale changes",()=>{
  const cropped=structuredClone(ps);
  cropped[2].y=.98;
  assert.match(framingHint(plan,cropped,null),/ankle.*bottom/);
  assert.match(framingHint(plan,ps,"short"),/closer/);
  assert.ok(scaleHint(ps,640,480,1.2));
  assert.equal(scaleHint(ps,640,480,.53),null);
});
test("view suggestions require a visible torso and advise on the projected view",()=>{
  const lm=[];
  for(const [i,x,y] of [[11,.3,.2],[12,.7,.2],[23,.35,.7],[24,.65,.7]])
    lm[i]={x,y,visibility:1};
  assert.match(viewHint(plan,lm,640,480),/side view/);
  lm[12].x=.32;
  lm[24].x=.37;
  assert.match(viewHint({exercise:"shoulder"},lm,640,480),/front view/);
  lm[24].visibility=.4;
  assert.equal(viewHint(plan,lm,640,480),null);
});
test("observer scoring separates untested movements, zero reference and missing reference",()=>{
  const trial={plan:{...plan,side:"Left"},calibration:{angle:3},detected:1,seconds:1,latencies:[6],
    tracking:{frames:1,excluded:{},interruptions:0}};
  const results=byExercise([compareTrial(trial,1,0),compareTrial(trial,2)]);
  const knee=results.find(r=>r.exercise==="knee");
  assert.equal(knee.counts.countMAE,.5);
  assert.equal(knee.references,1);
  assert.equal(knee.startMAE,3);
  assert.equal(knee.right,null);
  assert.equal(results.filter(r=>r.counts===null).length,29);
  assert.throws(()=>compareTrial(trial,0,181));
});
