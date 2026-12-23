import test from "node:test";
import assert from "node:assert/strict";
import {historyRows,series} from "./src/recoveryData.js";
const plan={exercise:"knee",side:"Left",sets:1,reps:4};
const plans=[{id:1,data:plan},{id:2,data:{...plan,side:"Right"}},
  {id:3,data:{...plan,reps:2}},{id:4,data:{...plan,exercise:"squat"}}];
const session=(id,parent_id,extra={})=>({id,parent_id,data:{
  started:"2026-12-0"+id+"T11:00:00Z",events:[{min:25,max:95},{min:15,max:105}],...extra}});
const rows=historyRows([session(5,4),session(4,3,{pain:4,difficulty:3}),
  session(3,1,{events:[]}),session(2,2),session(1,1,{pain:0,difficulty:1})],plans);
const values=k=>series(rows,"knee/Left",k).map(r=>r.value);
test("pain zero and skipped responses remain distinct in chronological order",()=>{
  assert.deepEqual(values("pain"),[0,null,4]);
  assert.deepEqual(values("difficulty"),[1,null,3]);
});
test("recovery isolates side and movement and uses each revision's rep goal",()=>{
  assert.deepEqual(values("completion"),[50,0,100]);
  assert.deepEqual(series(rows,"knee/Right","completion").map(r=>r.id),[2]);
  assert.deepEqual(series(rows,"elbow/Left","pain"),[]);
});
test("mean projected change has a gap when no repetition was measured",()=>{
  assert.deepEqual(values("span"),[80,null,80]);
});
