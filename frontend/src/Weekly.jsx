import { Ratings } from "./Recovery";
import {useState,useEffect} from "react";
import {createPortal} from "react-dom";
import {attendance} from "./attendance";
import {weekStart,weekly,reminderDate,calendarFile} from "./weekly.js";
import {templates} from "./motion";
import {useLocalDay} from "./Schedule";
import "./weekly.css";

const native = navigator.userAgent.includes("PhysioMotion/");
const short=d=>d.toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"});
const status={met:"Goal met",partial:"Below goal",missing:"No record",due:"Due today",upcoming:"Upcoming"};

export function Reminder({plans,sessions,choose}) {
  const [time,setTime]=useState("09:00");
  const [now,tick]=useState(()=>new Date());
  useEffect(()=>{
    const refresh=()=>tick(new Date());
    const timer=setInterval(refresh,30000);
    window.addEventListener("focus",refresh);
    return ()=>{clearInterval(timer);window.removeEventListener("focus",refresh);};
  },[]);
  if (!plans.some(p=>p.data.weekdays)) return null;
  const {days,counts}=attendance(plans,sessions,now);
  const due=days.flatMap(d=>d.rows).filter(r=>r.state==="due");
  const when=reminderDate(plans,sessions,now,time);
  const href=when && (native ? "/device/reminder/"+when.getTime() :
    "data:text/calendar;charset=utf-8,"+encodeURIComponent(calendarFile(when,now)));
  return <div className="pmReminder">
    <strong>{due.length ? due.length+" due today" : "Nothing outstanding today"}</strong>
    {due.map(r=><button key={r.id} type="button" onClick={()=>choose(r.id)}>
      {templates[r.data.exercise].name} · {r.data.side} →</button>)}
    {counts.missing>0 && <p>{counts.missing} scheduled {counts.missing===1?"exercise has":"exercises have"} no saved record in the past 14 days. Check attendance below.</p>}
    <details><summary>Set a calendar reminder</summary>
      <label>Reminder time<input type="time" required value={time} onChange={e=>setTime(e.target.value)} /></label>
      {when ? <a href={href} download={native?undefined:"schedule.ics"}>
        {native?"Open calendar":"Download calendar event"} · {short(when)} at {time}</a> : <p>Choose a valid time.</p>}
      <p>Save the one-time event in your calendar and check its alert setting. The title is “Check your schedule”. Calendar events stay unchanged if your plan changes.</p>
    </details>
  </div>;
}

export function FollowUp({patients,active,sessions,profile}) {
  const now=useLocalDay();
  const records=sessions.map(e=>({plan:e.parent_id,saved:e.created,reps:e.data.events.length}));
  const missing=attendance(active,records,now).days.flatMap(d=>d.rows
    .filter(r=>r.state==="missing").map(r=>({...r,date:d.date})));
  const owners=new Map(active.map(a=>[a.id,a.patient_id]));
  const alerts=new Map();
  for(const r of missing) {
    const id=owners.get(r.id);
    if(!alerts.has(id)) alerts.set(id,[]);
    alerts.get(id).push(r);
  }
  if(!alerts.size) return null;
  return <details className="clinicLog followUp" open>
    <summary>Missed session alerts · {alerts.size} {alerts.size===1?"patient":"patients"}</summary>
    <p>Current plans · Last 14 days. Confirm missing records with the patient.</p>
    {[...alerts].map(([id,rows])=><button className="row" key={id} onClick={()=>profile(id,"Reports",rows[0].date)}>
      <strong>{patients.find(p=>p.id===id)?.name} · #{id}</strong>
      <span>{rows.length} without a record · Latest {short(rows[0].date)} · {templates[rows[0].data.exercise].name}</span>
    </button>)}
  </details>;
}

function Estimates({attempt,plan}) {
  const events=attempt.data.events;
  const posture = attempt.data.tracking?.posture;
  const excluded = posture && (Object.values(posture).reduce((n,v)=>n+v,0))
    ? <small>Excluded · Form {posture.form + (posture.extra??0) + (posture.both??0)} · Movement unclear {posture.movement??0} · Torso {posture.torso} · Unverified {posture.unseen}</small> : null;
  if(!events.length) return excluded;
  const observed=events.filter(r=>Number.isFinite(r.formChange));
  const flagged=observed.filter(r=>r.formChange>(plan.formLimit ?? 15));
  const low=Math.min(...events.map(r=>r.min)), high=Math.max(...events.map(r=>r.max));
  return <>{excluded}<small>Camera estimate {Math.round(low)}°–{Math.round(high)}° · {observed.length
    ? flagged.length+" of "+observed.length+" measured reps above form limit"
    : "Form not measured"}</small></>;
}

export function WeeklyReport({patient,plans,sessions,focusDate}) {
  const now=useLocalDay();
  const [offset,change]=useState(()=>focusDate ?
    Math.round((weekStart(focusDate)-weekStart(now))/604800000) : 0);
  const w=weekly(plans,sessions,now,offset);
  const prev=weekly(plans,sessions,now,offset-1);
  const trend=[3,2,1,0].map(ago=>weekly(plans,sessions,now,offset-ago).rate);
  const trendLabels=[3,2,1,0].map(ago=>short(weekly(plans,sessions,now,offset-ago).start));
  const details=new Map(plans.map(p=>[p.id,p.data]));
  const names=new Map(plans.map(p=>[p.id,templates[p.data.exercise].name+" · "+p.data.side+" · v"+p.data.version]));
  const earliest=Math.min(...plans.map(p=>+new Date(p.created)),+now);
  const report=<div className="pmWeek">
    <h2>Weekly progress</h2>
    <p>{patient.name} · #{patient.id}<br/>{short(w.start)} – {short(w.end)} {w.end.getFullYear()}</p>
    <div className="weekTools">
      <button className="light" disabled={earliest>=+new Date(w.start.toDateString())} onClick={()=>change(offset-1)}>Earlier week</button>
      <button className="light" disabled={!offset} onClick={()=>change(offset+1)}>Later week</button>
      {native?<a href="/device/print-week">Print / PDF</a>:<button className="light" onClick={()=>window.print()}>Print / PDF</button>}
    </div>
    <div className="weekRate"><strong>{w.rate===null?"—":w.rate+"%"}</strong>
      <div>Scheduled exercises recorded · {w.recorded} of {w.assessed}
        <br/>Previous week · {prev.rate===null?"No attendance data":prev.rate+"% recorded"}</div></div>
    <div className="adherenceTrend" aria-label="Four week adherence trend">
      <strong>Four-week adherence</strong>
      <div className="trendBars">
        {trend.map((value,i)=><div className="trendBar" key={trendLabels[i]}>
          <span title={value===null ? "No attendance data" : value+"% recorded"} style={{height:(value ?? 0)+"%"}} />
          <b>{value===null ? "—" : value+"%"}</b>
          <small>{trendLabels[i]}</small>
        </div>)}
      </div>
      <small>Recorded scheduled exercise days. Missing weeks have no bar.</small>
    </div>
    <p>{w.totals.met} met goal · {w.totals.partial} below goal · {w.totals.missing} without a record · {w.totals.due} due today · {w.totals.upcoming} upcoming</p>
    <p>One record per scheduled exercise and day. The best single attempt determines the rep goal. Pending and upcoming exercises stay out of the percentage.</p>
    {w.rows.map(r=><div className="weekLine" key={r.id+r.day}>
      <span>{short(r.date)}</span><div>{names.get(r.id)}<br/>{r.data.name}</div>
      <strong className={r.state}>{status[r.state]} · {r.count===undefined ? r.goal+" planned" : r.count+"/"+r.goal}</strong>
    </div>)}
    {!w.rows.length && <p>No scheduled exercises this week.</p>}
    <h3>All saved attempts</h3>
    <p>{w.saves} {w.saves===1?"session":"sessions"} · {w.reps} reps · {Math.round(w.seconds)} s total · {Math.round(w.lost)} s tracking lost</p>
    {w.log.map(s=><div className="weekLine" key={s.id}>
      <span>{short(new Date(s.created))}</span><div>{names.get(s.parent_id)}<br/>{s.data.source || "Clinic"}</div>
      <strong>{s.data.events.length} reps · {Math.round(s.data.seconds)} s</strong>
      <Ratings data={s.data} />
      <Estimates attempt={s} plan={details.get(s.parent_id)} />
    </div>)}
    <p>Camera angles and form flags need therapist review. Based on local save dates. Attempts include repeats and flexible plans. A new plan version takes effect on its creation date. Missing records do not confirm inactivity.</p>
  </div>;
  return <>{report}{createPortal(<div className="weekPrint">{report}</div>,document.body)}</>;
}
