const key = d => d.toLocaleDateString("sv-SE");
const shift = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate()+n, 12);
export function weekStart(now, offset=0) {
  return shift(now, 1-(now.getDay() || 7)+7*offset);
}

// Each assignment contributes at most one scheduled opportunity per local day.
// A replacement owns the change date. Older saves remain in the session totals.
export function weekly(plans, sessions, now, offset=0) {
  const start = weekStart(now,offset), end = shift(start,6);
  const replaced = new Map(plans.filter(p=>p.parent_id).map(p=>[p.parent_id,key(new Date(p.created))]));
  const today = key(now), first = key(start), last = key(end);
  const attempts = new Map();
  let seconds=0, lost=0, reps=0, saves=0;
  const ids = new Set(plans.map(p=>p.id));
  const log=[];
  for (const s of sessions) {
    const date=key(new Date(s.created));
    if (!ids.has(s.parent_id) || date<first || date>last || date>today) continue;
    const n=s.data.events.length, id=s.parent_id+"/"+date;
    attempts.set(id,Math.max(attempts.get(id) ?? 0,n));
    saves++;
    seconds+=s.data.seconds;
    lost+=s.data.lost ?? 0;
    reps+=n;
    log.push(s);
  }
  const rows=[];
  for (const {id,created,data} of plans) {
    if (data.status!=="Active" || !data.weekdays || data.retired) continue;
    const assigned=key(new Date(created)), until=replaced.get(id);
    for (let i=0;i<7;i++) {
      const date=shift(start,i), day=key(date);
      if (day<assigned || day<data.start || (until && day>=until) ||
          !data.weekdays.includes(String(i+1))) continue;
      const count=attempts.get(id+"/"+day);
      const goal=data.reps*data.sets;
      const state=count!==undefined ? (count>=goal ? "met":"partial")
        : day<today ? "missing" : day===today ? "due":"upcoming";
      rows.push({id,data,date,day,count,goal,state});
    }
  }
  rows.sort((a,b)=>a.date-b.date);
  const totals={met:0,partial:0,missing:0,due:0,upcoming:0};
  for(const r of rows) totals[r.state]++;
  const recorded=totals.met+totals.partial;
  const assessed=recorded+totals.missing;
  return {start,end,rows,totals,recorded,assessed,log,saves,seconds,lost,reps,
    rate:assessed ? Math.round(100*recorded/assessed) : null};
}

export function reminderDate(plans, sessions, now, time) {
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const [h,m]=time.split(":").map(Number);
  const done=new Set(sessions.map(s=>s.plan+"/"+key(new Date(s.saved))));
  for(let i=0;i<=7;i++) {
    const when=shift(now,i);
    when.setHours(h,m,0,0);
    if(when<=now || when.getHours()!==h) continue;
    const day=key(when);
    if(plans.some(({id,data})=>data.start<=day && data.weekdays?.includes(String(when.getDay()||7))
      && !done.has(id+"/"+day))) return when;
  }
  return null;
}

export function calendarFile(when,now) {
  const stamp=d=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d+Z/,"Z");
  return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//PhysioMotion//Schedule//EN",
    "BEGIN:VEVENT","UID:"+when.getTime()+"@physiomotion.local","DTSTAMP:"+stamp(now),
    "DTSTART:"+stamp(when),"DTEND:"+stamp(new Date(+when+600000)),
    "SUMMARY:Check your schedule","CLASS:PRIVATE","BEGIN:VALARM","ACTION:DISPLAY",
    "DESCRIPTION:Check your schedule","TRIGGER:PT0S","END:VALARM","END:VEVENT","END:VCALENDAR",""].join("\r\n");
}
