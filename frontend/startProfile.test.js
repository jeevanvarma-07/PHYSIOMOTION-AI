import test from "node:test";
import assert from "node:assert/strict";
import { Motion, templates } from "./src/motion.js";
import { StartProfile, direction, needsFacing, startIssue } from "./src/startProfile.js";
import { MovementMonitor, dualStats, driftIssue, readChecks } from "./src/movementMonitor.js";
import { TrackingGate, sampleTracked } from "./src/tracking.js";

const seated=new Set(["knee","elbow","elbowExtension","heelSlide","standUp","march","sitHinge","seatedReach","seatedSide","overhead","highExtension","heelRaise","toeRaise"]);
function body(exercise,side,w,h) {
  const lm=Array(33).fill(null);
  const d=Number(side==="Right");
  const point=(x,y)=>({x:.5+(d?-x:x)*Math.min(w,h)/w,y:.5+y*Math.min(w,h)/h,visibility:.99});
  lm[23+d]=point(0,.05);
  lm[24-d]=point(-.15,.05);
  lm[11+d]=point(0,-.25);
  lm[25+d]=seated.has(exercise)?point(.2,.05):point(0,.25);
  lm[27+d]=seated.has(exercise)?point(.2,.25):point(0,.43);
  lm[13+d]=exercise==="highExtension"?point(.15,-.25):point(0,-.11);
  lm[15+d]=["bentReach","bentSide"].includes(exercise)?point(.13,-.11):point(0,.02);
  return lm;
}

for (const exercise of Object.keys(templates)) test(exercise+" start profile",()=>{
  for (const side of ["Left","Right"]) for (const [w,h] of [[640,480],[480,640]]) {
    const plan=Object.freeze({exercise,side,origin:40,target:110});
    const lm=body(exercise,side,w,h);
    assert.equal(startIssue(plan,lm,w,h),null);
    const dir=direction(plan,lm,w,h,1);
    assert.ok(dir);
    if(needsFacing(exercise)) assert.equal(direction(plan,lm,w,h,0),null);
    const readings={first:10,extra:20};
    const setup=new StartProfile();
    let state;
    for(let i=0;i<16;i++) state=setup.read(plan,readings,dir,null,i*40);
    assert.ok(state.profile);
    assert.equal(driftIssue(plan,state.profile,readings),null);
    assert.ok(driftIssue(plan,state.profile,{first:35,extra:20}));
    assert.ok(driftIssue(plan,state.profile,{first:10,extra:40}));
    assert.ok(!setup.read(plan,readings,dir,null,1200).profile);
    assert.ok(!setup.read(plan,{...readings,extra:null},dir,null,1240).profile);
    if(templates[exercise].view==="Side"){
      const wrong=body(seated.has(exercise)?"curl":"elbow",side,w,h);
      assert.ok(startIssue(plan,wrong,w,h));
    }
  }
});

test("differentiate bent, straight and raised upper arm positions",()=>{
  for(const [exercise,other] of [["bentReach","armLift"],["armLift","bentReach"],
    ["bentSide","shoulder"],["shoulder","bentSide"],["highExtension","elbow"],["elbow","highExtension"]])
    assert.ok(startIssue({exercise,side:"Left"},body(other,"Left",640,480),640,480));
});

test("stable references handle wraparound and reject drift during setup",()=>{
  const p={exercise:"knee"};
  const setup=new StartProfile();
  let state;
  for(let i=0;i<15;i++) state=setup.read(p,{first:i%2?179:-179,extra:90},{sign:0},null,i*40);
  assert.ok(state.profile);
  assert.equal(driftIssue(p,state.profile,{first:179,extra:90}),null);
  assert.ok(!setup.read(p,{first:150,extra:90},{sign:0},null,600).profile);
});

for(const exercise of ["armLift","backReach","shoulder","bentReach","seatedReach","overhead","bentSide","seatedSide","wallWalk","hipLift","legLift","march","hipSide"])
  test(exercise+" mirrored direction and wrong-way rejection",()=>{
    for(const side of ["Left","Right"]) for(const wrong of [false,true]) {
      const right=side==="Right", d=Number(right), facing=right?-1:1;
      const hip=["hipLift","legLift","march","hipSide"].includes(exercise);
      const march=exercise==="march";
      const plan={exercise,side,sets:1,reps:2,origin:march?85:hip?170:10,target:march?70:hip?135:45};
      const m=new Motion(plan,7), monitor=new MovementMonitor(plan), gate=new TrackingGate(plan);
      const stats=dualStats(), profile=new StartProfile();
      for(let i=0;i<120;i++){
        const t=i/25;
        const fraction=Math.max(0,Math.min(1,(i-25)/30,(100-i)/30));
        const theta=((march?90:0)+fraction*(march?30:55)*(wrong?-1:1))*
          Math.PI/180*facing*(exercise==="backReach"?-1:1);
        const lm=body(exercise,side,640,480);
        const pivot=lm[(hip?23:11)+d];
        const tip=lm[(hip?25:13)+d];
        const dx=.14*Math.sin(theta)*.75,dy=.14*Math.cos(theta);
        tip.x=pivot.x+dx;
        tip.y=pivot.y+dy;
        if(exercise==="legLift") lm[27+d]={...tip,x:tip.x+dx,y:tip.y+dy};
        if(!hip && !["bentReach","bentSide","wallWalk"].includes(exercise))
          lm[15+d]={...tip,x:tip.x+dx,y:tip.y+dy};
        if(["bentReach","bentSide"].includes(exercise))
          lm[15+d]={...tip,x:tip.x+dy*.75,y:tip.y-dx/.75};
        if(exercise==="wallWalk") lm[15+d]={...tip,x:.65};
        const frame=gate.read([lm],640,480,t,m);
        sampleTracked(m,frame,t);
        const r=readChecks(plan,lm,640,480);
        r.direction=direction(plan,lm,640,480,facing);
        r.startIssue=startIssue(plan,lm,640,480);
        if (!i) {
          for (let k=0;k<=15;k++)
            monitor.profile=profile.read(plan,r,r.direction,r.startIssue,k*40).profile;
          assert.ok(monitor.profile);
        }
        monitor.sample(m,frame.value==null?{}:r,t,stats);
      }
      assert.equal(m.events.length,Number(!wrong),JSON.stringify({side,wrong,stats}));
      if (march && wrong) assert.equal(m.partial,0);
      else assert.equal(stats.movement,Number(wrong));
    }
  });
