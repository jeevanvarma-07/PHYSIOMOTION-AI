import test from "node:test";
import assert from "node:assert/strict";
import { CameraGuide } from "./src/cameraGuide.js";
import { cameraHint, liveCue } from "./src/liveCue.js";
import { Motion, points, templates } from "./src/motion.js";
import { TrackingGate, sampleTracked } from "./src/tracking.js";
import { vectors, sweep } from "./src/exerciseValidation.js";

for (const exercise of Object.keys(vectors)) {
  test(exercise + " rechecks the start after losing a person", () => {
    for (const side of ["Left","Right"]) for (const [w,h] of [[720,1280],[1280,720]]) {
      const {plan,frames} = sweep(exercise,side,w,h,"complete");
      const motion = new Motion(plan);
      const gate = new TrackingGate(plan);
      const guide = new CameraGuide();
      const hint = cameraHint("absent",plan);
      assert.ok(hint.includes(templates[exercise].view === "Front" ? "facing" : side.toLowerCase()));
      let index = 0, restored = false;
      for (let cycle = 0; cycle < 3; cycle++) {
        for (const [i,f] of frames.entries()) {
          const missing = cycle === 1 && i >= 37 && i < 56;
          const poses = missing ? [] : f.poses;
          const t = index++ / 25;
          const frame = gate.read(poses,w,h,t,motion);
          sampleTracked(motion,frame,t);
          const info = guide.read(motion,frame,points(poses[0],plan),w,h,null,t*1000);
          const cue = liveCue(motion,frame.reason,null,info);
          if (missing) assert.equal(cue.title,"Tracking unavailable");
          if (cycle === 1 && cue.title === "Tracking restored") restored = true;
          if (cycle === 1) assert.equal(motion.events.length,1);
          if (cycle === 2 && i === 20) assert.equal(cue.title,"Ready");
        }
      }
      assert.ok(restored);
      assert.equal(motion.partial,1);
      assert.equal(motion.events.length,2);
    }
  });
}

test("edge warnings, distance changes and completion have distinct priorities", () => {
  const guide = new CameraGuide();
  const {plan} = sweep("elbow","Right",640,480,"complete");
  const m = new Motion(plan);
  m.phase = "Ready";
  m.value = 170;
  const ps = [.5,.3,.02].map(x=>({x,y:.5,visibility:1}));
  const read = (ms,reason,scale) => guide.read(m,{reason},ps,640,480,scale,ms);
  assert.ok(!read(0).advice);
  assert.ok(!read(299).advice);
  assert.match(read(300).advice,/wrist.*left/);
  ps[2].x = 1.01;
  assert.match(read(320,"outside").detail,/wrist.*right/);
  ps[2].x = .1;
  assert.ok(!read(340,null,.2).advice);
  assert.match(read(650,null,.2).advice,/phone distance/);
  guide.reset();
  assert.ok(!read(660,null,.2).advice);
  m.events.push({},{});
  assert.equal(liveCue(m,"outside",null,{restart:true}).kind,"done");
});
