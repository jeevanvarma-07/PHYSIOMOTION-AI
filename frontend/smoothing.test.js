import assert from "node:assert/strict";
import test from "node:test";
import { vectors } from "./src/exerciseValidation.js";
import { Motion } from "./src/motion.js";
import { SkeletonFilter, TrackingGate, sampleTracked } from "./src/tracking.js";

// Independent image-plane geometry. Four seconds each way and a 1 s hold
// requirement. Disturb only the observed distal point, never the plan.
function replay(exercise, side, w, h, fps, mode, version) {
  const [ids, start, end] = vectors[exercise];
  const sign = Math.sign(end-start);
  const plan = {exercise,side,origin:start+sign*4,target:mode==="exact"?end:end-sign,sets:1,reps:2,hold:1};
  const m = new Motion(plan,version);
  const gate = new TrackingGate(plan);
  const right = Number(side==="Right");
  const size = Math.min(w,h);
  const pt = (r,a) => ({visibility:.98,
    x:.5+(right?-1:1)*Math.sin(a*Math.PI/180)*r*size/w,
    y:.5-Math.cos(a*Math.PI/180)*r*size/h});
  const hold = mode==="brief" ? .3 : 1.8;
  const goal = mode==="short" ? end-3*sign : end;
  for(let i=0;i<(10+hold)*fps;i++) {
    const t = i/fps;
    const progress = Math.max(0,Math.min(1,(t-1)/4,(9+hold-t)/4));
    let theta = start+(goal-start)*progress;
    if(mode==="still") theta = start;
    if(mode!=="clean" && mode!=="exact" && i%Math.round(fps*.4)===0)
      theta += (mode==="short" ? 1 : -1)*sign*4;
    const lm = Array(33).fill(null);
    lm[ids[0]+right] = pt(.2,0);
    lm[ids[1]+right] = pt(0,0);
    lm[ids[2]+right] = pt(.15,theta);
    if(mode==="missing" && t>5.4 && t<6.3) lm[ids[2]+right].visibility=.2;
    const frame = gate.read([lm],w,h,t,m);
    sampleTracked(m,frame,t);
  }
  return m.events;
}

let previous=0, current=0, n=0;
for (const exercise of Object.keys(vectors)) {
  test(exercise+" slow movements and noisy holds",()=>{
    for(const side of ["Left","Right"]) for(const [w,h] of [[720,1280],[1280,720]])
      for(const fps of [15,25,30]) {
        previous+=replay(exercise,side,w,h,fps,"noisy",3).length;
        for(const mode of ["clean","noisy","exact","brief","short","still","missing"]) {
          const events = replay(exercise,side,w,h,fps,mode,4);
          const expected = Number(mode==="clean" || mode==="noisy" || mode==="exact");
          assert.equal(events.length,expected,[exercise,side,w,fps,mode].join(" "));
          if(expected) assert.ok(events[0].hold>=1);
          if(mode==="noisy") { current+=events.length; n++; }
        }
      }
  });
}
test.after(()=>console.log("Synthetic noisy holds", {previous,current,n}));

test("skeleton reduces stationary jitter without retaining missing or swapped joints",()=>{
  const filter=new SkeletonFilter();
  const p=(x,visibility=1)=>({x,y:.5,visibility});
  let raw=0, filtered=0;
  for(let i=0;i<100;i++) {
    const x=.5+.004*(i%2?1:-1);
    const [q]=filter.read([p(x)],640,480,i/25,null);
    raw+=(x-.5)**2;
    filtered+=(q.x-.5)**2;
  }
  const ratio=Math.sqrt(filtered/raw);
  console.log("Stationary RMS ratio",ratio);
  assert.ok(ratio<.6);
  assert.equal(filter.read([p(.51,.4)],640,480,4,"hidden")[0],null);
  assert.equal(filter.read([p(.52)],640,480,4.04,null)[0].x,.52);
  assert.equal(filter.read([p(.8)],640,480,4.08,null)[0].x,.8);
  assert.equal(filter.read(null,640,480,4.12,"crowd"),undefined);
  assert.equal(filter.read([p(.81)],640,480,4.16,null)[0].x,.81);
  assert.equal(filter.read([p(.82)],480,640,4.2,null)[0].x,.82);
});

test("two slow cycles at irregular frame intervals return exactly to the assigned start",()=>{
  for(const [exercise,[,origin,target]] of Object.entries(vectors)) {
    const m = new Motion({exercise,origin,target,sets:1,reps:3,hold:.5});
    const steps = [.034,.065,.045,.055,.036];
    for(let t=0,i=0;t<24;t+=steps[i++%steps.length]) {
      const phase=t%12;
      const progress=Math.max(0,Math.min(1,(phase-1)/4,(11-phase)/4));
      m.sample(origin+(target-origin)*progress,t);
    }
    assert.equal(m.events.length,2,exercise);
    assert.equal(m.partial,0,exercise);
  }
});

test("a settled observation just below target never rounds up",()=>{
  const m = new Motion({exercise:"knee",origin:40,target:120,sets:1,reps:1,hold:.5});
  for(let i=0;i<200;i++) m.sample(i<30 || i>=160 ? 40 : 119.999,i/25);
  assert.equal(m.events.length,0);
  assert.equal(m.partial,1);
});
