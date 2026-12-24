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

function checkedCycles(plan, scenarios, fps) {
  const m = new Motion(plan, 5);
  const observer = new FormMonitor(plan);
  const stats = {form:0,torso:0,unseen:0};
  const warnings = [];
  let index = 0;
  for (const mode of scenarios) {
    for (let i=0; i<fps*3; i++) {
      const t=index++/fps;
      const active=i>=fps*.6 && i<fps*2;
      const spike=i===fps;
      const change=active && (mode==="form" || (mode==="brief" && spike)) ? 24 : 0;
      const value=read(plan,change,mode==="unseen" && spike);
      const tilt=mode==="torso" && active ? 24 : 0;
      const degrees=active ? 135 : 30;
      const before=m.events.length;
      m.sample(m.sign>0?degrees:180-degrees,t,tilt);
      assert.equal(m.events.length,before,"a candidate cannot count before verification");
      const status=observer.sample(m,mode==="last" && m.candidate ? null : value,t,false,stats);
      const cue=liveCue(m,null,status);
      if(status?.rejected) {
        assert.match(cue.title+" "+cue.detail,/Rep not counted/);
        assert.ok(!cue.detail.includes("undefined"));
        if (!warnings.some(x=>x.mode===mode)) warnings.push({mode,at:i/fps});
      }
    }
  }
  return {m,stats,warnings};
}
for (const exercise of Object.keys(geometry)) {
  test(exercise+" v5 excludes posture failures and accepts the next verified rep",()=>{
    for (const side of ["Left","Right"]) for(const fps of [15,30]) {
      const plus=templates[exercise].sign>0;
      const plan={exercise,side,origin:plus?40:140,target:plus?120:60,reps:8,sets:1,trunkLimit:10};
      const {m,stats,warnings}=checkedCycles(plan,["form","steady","unseen","torso","brief","last","steady"],fps);
      assert.deepEqual(stats,{form:1,torso:1,unseen:2});
      assert.equal(m.partial,4);
      assert.equal(m.events.length,3);
      assert.ok(m.events.every(e=>e.formChange===0 && e.trunk<.001));
      assert.ok(warnings.find(w=>w.mode==="form").at<=1.05);
      const allowed=checkedCycles({...plan,formLimit:30},["form"],fps);
      assert.equal(allowed.m.events.length,1);
      assert.ok(Math.abs(allowed.m.events[0].formChange-24)<.01);
    }
  });
}

import { sweep } from "./src/exerciseValidation.js";
import { TrackingGate, sampleTracked } from "./src/tracking.js";

// Preserve the full primary excursion while independently changing the
// monitored segment. Both measurements come from the very same frame.
test("all 30 landmark paths require verified posture in portrait and landscape",()=>{
  for(const exercise of Object.keys(geometry)) for(const side of ["Left","Right"])
    for(const [w,h] of [[720,1280],[1280,720]]) for(const fault of [false,true]) {
      const {plan,frames}=sweep(exercise,side,w,h,"complete");
      const m=new Motion(plan,5), gate=new TrackingGate(plan), monitor=new FormMonitor(plan);
      const stats={form:0,torso:0,unseen:0};
      const [a,b,c]=geometry[exercise].map(i=>i+Number(side==="Right" && exercise!=="hipSide"));
      const s=Math.min(w,h);
      const offset=(p,theta)=>({x:p.x+Math.cos(theta)*.11*s/w,y:p.y+Math.sin(theta)*.11*s/h,visibility:.98});
      let initial;
      for(const [i,{poses,time}] of frames.entries()) {
        const lm=poses[0];
        let theta=fault ? Math.max(0,Math.min(1,(i-32)/10,(83-i)/10))*.42 : 0;
        if(c!=null) {
          lm[c]=offset(lm[b],Math.atan2((lm[b].y-lm[a].y)*h,(lm[b].x-lm[a].x)*w)+theta);
        } else if(lm[a] && lm[b]) {
          // In a seated hinge the thigh stays fixed while the torso rotates.
          const axis=Math.atan2((lm[b].y-lm[a].y)*h,(lm[b].x-lm[a].x)*w);
          initial??=axis;
          theta+=initial-axis;
          for(const p of lm.filter(Boolean)) {
            const x=(p.x-.5)*w, y=(p.y-.48)*h;
            p.x=.5+(x*Math.cos(theta)-y*Math.sin(theta))/w;
            p.y=.48+(x*Math.sin(theta)+y*Math.cos(theta))/h;
          }
        } else if(lm[b]) lm[a]=offset(lm[b],theta);
        else {
          lm[a]??={x:.45,y:.55,visibility:.98};
          lm[b]=offset(lm[a],theta);
        }
        const frame=gate.read(poses,w,h,time,m);
        sampleTracked(m,frame,time);
        monitor.sample(m,frame.value==null?null:formAngle(plan,lm,w,h),time,false,stats);
      }
      const label=[exercise,side,w,fault].join(" ");
      assert.equal(stats.form,Number(fault),label);
      assert.equal(m.events.length,Number(!fault),label);
    }
});
