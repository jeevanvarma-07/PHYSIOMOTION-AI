import test from "node:test";
import assert from "node:assert/strict";
import {sweep,vectors} from "./src/exerciseValidation.js";
import {evaluate} from "./src/evaluation.js";

function replay(exercise,side,mode,width,height) {
  const input=sweep(exercise,side,width,height,mode==="partial"?"shortfall":"complete");
  const index=mode==="return" ? 83 : mode==="target" ? 57 : 38;
  const distal=vectors[exercise][0][2]+Number(side==="Right");
  const {frames}=input;
  frames[index].poses[0][distal].visibility=.4;
  if(mode==="double") frames[index+1].poses[0][distal].visibility=.4;
  if(mode==="crowd") frames[index+1].poses.push(frames[index+1].poses[0]);
  if(mode==="jump") frames[index+1].poses[0][distal].x=.99;
  if(mode==="absent") frames[index].poses=[];
  if(mode==="delay") for(const f of frames.slice(index+1)) f.time+=.18;
  return evaluate(input);
}

for(const exercise of Object.keys(vectors)) {
  test(exercise+" resumes only a verified mid-motion visibility dip",()=>{
    for(const side of ["Left","Right"]) for(const [w,h] of [[720,1280],[1280,720]]) {
      for(const mode of ["out","return","double","crowd","target","absent","jump","delay","partial"]) {
        const result=replay(exercise,side,mode,w,h);
        const complete=mode==="out" || mode==="return";
        assert.equal(result.current,Number(complete),side+" "+mode);
        if(complete) {
          assert.equal(result.stats.excluded.hidden,1);
          assert.ok(result.lost+result.events.reduce((n,e)=>n+e.out+e.hold+e.back,0)<=result.seconds+.001);
          assert.equal(result.events[0].trunk,null);
        }
      }
    }
  });
}
