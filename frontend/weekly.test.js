import test from "node:test";
import assert from "node:assert/strict";
import {weekly,reminderDate,calendarFile} from "./src/weekly.js";
const now=new Date(2026,11,23,10);
const plan={id:1,created:"2026-12-10T12:00:00",data:{status:"Active",weekdays:"1234567",start:"2026-12-01",sets:2,reps:3}};
const save=(date,n,parent_id=1)=>({parent_id,created:date+"T11:00:00",data:{events:Array(n),seconds:15,lost:2}});
test("weekly attendance counts repeats once but keeps every saved attempt",()=>{
  const w=weekly([plan],[save("2026-12-21",2),save("2026-12-21",6),save("2026-12-20",1),save("2026-12-22",2,99)],now);
  assert.equal(w.rate,50);
  assert.deepEqual(w.totals,{met:1,partial:0,missing:1,due:1,upcoming:4});
  assert.deepEqual([w.saves,w.seconds,w.lost,w.reps],[2,30,4,8]);
});
test("replacement owns its date, paused plans stop accrual, prior weeks survive",()=>{
  const next={...plan,id:2,parent_id:1,created:"2026-12-22T14:00:00"};
  const paused={...next,id:3,parent_id:2,created:"2026-12-23T09:00:00",data:{...plan.data,status:"Paused"}};
  const list=[plan,next,paused];
  const result=weekly(list,[save("2026-12-22",0,2)],now);
  assert.deepEqual(result.rows.map(r=>r.state),["missing","partial"]);
  assert.equal(weekly(list,[],now,-1).totals.missing,7);
});
test("flexible activity and only upcoming work have no adherence percentage",()=>{
  const flexible={...plan,data:{...plan.data,weekdays:""}};
  assert.equal(weekly([flexible],[save("2026-12-21",3)],now).rate,null);
  assert.equal(weekly([plan],[],new Date(2026,11,21)).rate,null);
  assert.equal(weekly([plan],[],new Date(2027,0,1)).start.getDate(),28);
});
test("calendar skips saves, past times and flexible days, and contains only generic text",()=>{
  const done=[{plan:1,saved:"2026-12-23T08:00:00"}];
  assert.equal(reminderDate([plan],done,now,"11:00").getDate(),24);
  assert.equal(reminderDate([plan],[],now,"09:00").getDate(),24);
  assert.equal(reminderDate([plan],[],now,"25:00"),null);
  assert.equal(reminderDate([],[],now,"11:00"),null);
  const event=calendarFile(reminderDate([plan],[],now,"11:00"),now);
  assert.match(event,/BEGIN:VALARM/);
  assert.match(event,/CLASS:PRIVATE/);
  assert.doesNotMatch(event,/patient|exercise/i);
});
