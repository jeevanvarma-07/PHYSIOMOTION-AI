import test from "node:test";
import assert from "node:assert/strict";
import { sweep, vectors } from "./src/exerciseValidation.js";
import { Motion } from "./src/motion.js";
import { MovementMonitor, readChecks, dualStats, secondChecks } from "./src/movementMonitor.js";
import { TrackingGate, sampleTracked } from "./src/tracking.js";
import { liveCue } from "./src/liveCue.js";

// Independent synthetic geometry. Preserve the prescribed joint angle while
// varying each compensating segment in the very same camera frame.
function pose(id,right,w,h,angle,phase,first,extra) {
  const lm=Array(33).fill(null);
  const size=Math.min(w,h);
  const p=(x,y)=>({x:.5+(right?-x:x)*size/w,y:.48+y*size/h,visibility:.98});
  const tip=(o,deg,r=.13)=> {
    const v=p(r*Math.cos(deg*Math.PI/180),r*Math.sin(deg*Math.PI/180));
    return {...v,x:o.x+v.x-.5,y:o.y+v.y-.48};
  };
  const [a,b,c]=vectors[id][0].map(x=>x+right);
  const hip=23+right, knee=25+right, ankle=27+right, shoulder=11+right;
  const foot=()=>{lm[29+right]=p(-.12,.29); lm[31+right]=tip(lm[29+right],first);};
  const x=extra/300;
  if(b===knee && ["knee","kneeCurl","heelSlide"].includes(id)){
    const slide=id==="heelSlide";
    const axis=180+(slide?extra:first);
    lm[b]=p(0,0); lm[a]=tip(lm[b],axis); lm[c]=tip(lm[b],axis+angle);
    lm[shoulder]=tip(lm[hip],270+(slide?first:extra));
  } else if(b===knee) {
    lm[c]=p(x,.22);
    lm[b]=tip(lm[c],270,.19);
    lm[a]=tip(lm[b],90+angle,.2);
    foot();
  } else if(b===hip) {
    const hinge=["hinge","sitHinge"].includes(id);
    lm[b]=p(["hipLift","march"].includes(id)?x:0,0);
    const axis=hinge ? 90+(id==="sitHinge"?first:0)-angle : 270+(id==="hipSide"?extra:first);
    lm[a]=tip(lm[b],axis,.19);
    lm[c]=tip(lm[b],axis+angle,.17);
    if(id==="hipSide") lm[24-right]=tip(lm[b],first);
    if(id==="hinge") foot();
    if(id==="sitHinge") {
      lm[29+right]=p(0,.32);lm[31+right]=tip(lm[29+right],extra);
    }
    if(id==="legLift" || id==="hinge") lm[ankle]=tip(lm[c],axis+angle+extra);
  } else if(b===shoulder) {
    const bent=["bentReach","bentSide","wallWalk"].includes(id);
    lm[b]=p(0,0);
    const axis=90+(bent?first:extra);
    lm[a]=tip(lm[b],axis,.2);
    lm[c]=tip(lm[b],axis-angle);
    lm[15+right]=id==="wallWalk"?p(.2+x,-phase*.15):tip(lm[c],axis-angle+(bent?90+extra:first));
  } else if(b===13+right) {
    lm[b]=p(0,0);
    if(id==="wallPress") {
      lm[a]=tip(lm[b],180);
      lm[c]=tip(lm[b],180+angle);
      lm[hip]=tip(lm[a],90);
      lm[ankle]=tip(lm[hip],90+extra);
      foot();
    } else {
      lm[a]=tip(lm[b],270+first);
      lm[c]=tip(lm[b],270+first+angle);
      lm[hip]=tip(lm[a],90+extra,.24);
    }
  } else {
    lm[b]=p(0,.2);
    lm[a]=tip(lm[b],270+extra);
    lm[c]=tip(lm[b],270+extra+angle);
    lm[hip]=tip(lm[a],180+(id==="toeRaise"?first:0));
    lm[shoulder]=tip(lm[hip],270+first);
  }
  return lm;
}

function run(id,side,w,h,mode) {
  const {plan,frames}=sweep(id,side,w,h,"complete");
  const m=new Motion(plan,6), gate=new TrackingGate(plan);
  const monitor=new MovementMonitor(plan), stats=dualStats();
  let initial,peak;
  for(const [i,f] of frames.entries()){
    const phase=Math.max(0,Math.min(1,(i-32)/10,(83-i)/10));
    const change=phase*24;
    const lm=pose(id,Number(side==="Right"),w,h,f.referenceAngle,phase,
      ["first","both"].includes(mode)?change:0,["extra","both"].includes(mode)?change:0);
    const frame=gate.read([lm],w,h,f.time,m);
    sampleTracked(m,frame,f.time);
    const values=frame.value==null?{}:readChecks(plan,lm,w,h);
    if (values.travel!=null) initial??=values.travel;
    if(i===59) peak=values.travel;
    if(mode==="stuck" && i>59) values.travel=peak;
    if(mode==="stationary") values.travel=initial;
    if(mode==="unseen" && i===50) values.extra=null;
    const status=monitor.sample(m,values,f.time,stats);
    if(status?.rejected) assert.match(JSON.stringify(liveCue(m,null,status)),/Rep not counted/);
  }
  return {m,stats};
}

for(const id of Object.keys(vectors)){
  test(id+" checks both segments, target movement and visibility",()=>{
    assert.ok(secondChecks[id]);
    for(const side of ["Left","Right"]) for(const [w,h] of [[720,1280],[1280,720]])
      for(const mode of ["steady","first","extra","both","stationary","stuck","unseen"]){
        const {m,stats}=run(id,side,w,h,mode);
        const label=JSON.stringify({id,side,w,mode,stats,partial:m.partial});
        assert.equal(m.events.length,Number(mode==="steady"),label);
        if(mode==="steady") assert.ok(m.events[0].extraChange<.001,label);
        else {
          const key=mode==="first"?"form":["stationary","stuck"].includes(mode)?"movement":mode;
          assert.equal(stats[key],1,label);
          assert.equal(m.partial,1,label);
        }
      }
  });
}

test("changing only the thigh cannot substitute for lower leg movement, even with permissive limits",()=>{
  for(const fps of [15,30]) for(const side of ["Left","Right"]) {
    const plan={exercise:"knee",side,origin:95,target:155,hold:1,formLimit:180,reps:4,sets:1};
    const m=new Motion(plan,6), gate=new TrackingGate(plan);
    const monitor=new MovementMonitor(plan), stats=dualStats();
    for(let i=0;i<fps*36;i++) {
      const time=i/fps, cycle=Math.floor(time/12), t=time%12;
      const phase=Math.max(0,Math.min(1,(t-1)/4,(11-t)/4));
      const lm=pose("knee",Number(side==="Right"),640,480,90+70*phase,phase,
        cycle===1?-70*phase:0,0);
      const frame=gate.read([lm],640,480,time,m);
      sampleTracked(m,frame,time);
      monitor.sample(m,frame.value==null?{}:readChecks(plan,lm,640,480),time,stats);
    }
    assert.equal(m.events.length,2);
    assert.equal(m.partial,1);
    assert.equal(stats.movement,1);
  }
});
