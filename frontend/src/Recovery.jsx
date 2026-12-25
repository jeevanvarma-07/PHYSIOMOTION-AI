import {useState} from "react";
import {templates} from "./motion";
import {groupKey,series,metrics} from "./recoveryData";
import "./recovery.css";

export function Ratings({data}) {
  if(data.pain==null && data.difficulty==null) return null;
  return <p className="ratings">
    {data.pain!=null && <b>Pain {data.pain}/10</b>}
    {data.difficulty!=null && <b>Difficulty {data.difficulty}/5</b>}
  </p>;
}

export function Feedback({values,update,disabled}) {
  return <fieldset className="afterExercise" disabled={disabled}>
    <legend>How did this session feel?</legend>
    <p>Optional. Your therapist sees these ratings when you save.</p>
    {["pain","difficulty"].map(field=>{
      const pain=field==="pain";
      return <label key={field}>{pain?"Pain after exercise":"Exercise difficulty"}
        <select value={values[field] ?? ""} onChange={e=>update({...values,
          [field]:e.target.value===""?undefined:Number(e.target.value)})}>
          <option value="">Skip this question</option>
          {Array.from({length:pain?11:5},(_,i)=>{
            const value=pain?i:i+1;
            const text=pain ? ({0:"No pain",10:"Worst imaginable pain"})[i] :
              ["Very easy","Easy","Moderate","Hard","Very hard"][i];
            return <option key={value} value={value}>{value}{text?" · "+text:""}</option>;
          })}
        </select>
      </label>;
    })}
  </fieldset>;
}

const date=r=>new Date(r.started).toLocaleDateString("en-GB",{day:"numeric",month:"short"});
export function Recovery({rows}) {
  const [chosen,pick]=useState("");
  const [metric,setMetric]=useState("completion");
  if(!rows.length) return null;
  const groups=new Map(rows.map(r=>[groupKey(r),templates[r.exercise].name+" · "+r.side]));
  const group=groups.has(chosen)?chosen:groupKey(rows[0]);
  const all=series(rows,group,metric);
  const points=all.slice(-12);
  const recorded=points.filter(r=>r.value!==null);
  const {min,max,unit,label}=metrics[metric];
  const x=i=>points.length===1?164:36+255*i/(points.length-1);
  const y=v=>111-92*(v-min)/(max-min);
  const latest=points.at(-1);
  const format=r=>r.value===null?"No entry":r.value+unit;
  return <div className="recovery">
    <h2>Recovery trends</h2>
    <div className="recoveryControls">
      <label>Exercise and side<select value={group} onChange={e=>pick(e.target.value)}>
        {[...groups].map(([id,text])=><option key={id} value={id}>{text}</option>)}
      </select></label>
      <label>Graph measure<select value={metric} onChange={e=>setMetric(e.target.value)}>
        {Object.entries(metrics).map(([id,m])=><option key={id} value={id}>{m.label}</option>)}
      </select></label>
    </div>
    <div className="lastRating"><strong>{format(latest)}</strong>Latest session · {date(latest)}</div>
    <p className="graphContext">{recorded.length} of {points.length} sessions have a value for this measure.</p>
    {points.some(r=>r.value!==null) ? <svg viewBox="0 0 320 140" role="img"
      aria-label={label+" by session. "+points.map(r=>date(r)+" "+format(r)).join(", ")}>
      {[min,(min+max)/2,max].map(v=><g key={v}>
        <line x1="31" x2="301" y1={y(v)} y2={y(v)} stroke="#c2d5d8" strokeDasharray="3 3"/>
        <text x="25" y={y(v)+4} textAnchor="end">{v}</text>
      </g>)}
      {points.map((r,i)=>r.value===null?null:<g key={r.id}>
        {i>0 && points[i-1].value!==null && <line x1={x(i-1)} x2={x(i)}
          y1={y(points[i-1].value)} y2={y(r.value)} stroke="#007568" strokeWidth="2"/>}
        <circle cx={x(i)} cy={y(r.value)} r="5" fill="#007568" stroke="white" strokeWidth="2">
          <title>{date(r)} · {format(r)}</title>
        </circle>
      </g>)}
      {points.length>1 && <text x="32" y="133">{date(points[0])}</text>}
      <text x={points.length===1?164:300} textAnchor={points.length===1?"middle":"end"} y="133">{date(latest)}</text>
    </svg> : <p>No entries for this measure in the displayed sessions.</p>}
    <p>{points.length===1 ? "One session in this selection. Save another to compare." : "Last "+points.length+" sessions, equally spaced. Gaps mean no entry."}
      {metric==="span" && " Camera estimates depend on the view and assigned movement."}
      {metric==="completion" && " Each session uses its own assigned rep goal."}
      {metric==="difficulty" && " 1 is very easy and 5 is very hard."}
      {metric==="pain" && " 0 is no pain and 10 is the worst imaginable pain."}</p>
    <details><summary>View all plotted session values</summary>
      {points.map(r=><div className="recoveryRow" key={r.id}>
        <time>{new Date(r.started).toLocaleString()}</time><strong>{format(r)}</strong></div>)}
    </details>
  </div>;
}
