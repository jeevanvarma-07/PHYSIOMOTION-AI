export function historyRows(sessions, plans) {
  const index = new Map(plans.map(p => [p.id,p.data]));
  return sessions.map(({id,parent_id,data}) => {
    const plan = index.get(parent_id);
    const spans = data.events.map(r => r.max-r.min).filter(Number.isFinite);
    return {id, started:data.started, exercise:plan.exercise, side:plan.side,
      count:data.events.length, goal:plan.sets*plan.reps, pain:data.pain, difficulty:data.difficulty,
      span:spans.length ? spans.reduce((sum,v)=>sum+v,0)/spans.length : null};
  });
}

export const metrics = {
  pain: {label:"Pain after exercise", min:0, max:10, unit:"/10"},
  difficulty: {label:"Perceived difficulty", min:1, max:5, unit:"/5"},
  completion: {label:"Reps completed", min:0, max:100, unit:"%"},
  span: {label:"Mean angle change per rep", min:0, max:180, unit:"°"},
};
export const groupKey = r => r.exercise+"/"+r.side;
export function series(rows,group,metric) {
  return rows.filter(r=>groupKey(r)===group)
    .sort((a,b)=>Date.parse(a.started)-Date.parse(b.started)||a.id-b.id)
    .map(r=>{
      const value=metric==="completion" ? (r.goal>0 ? 100*r.count/r.goal : null) : r[metric];
      return {...r,value:Number.isFinite(value)? Math.round(value*10)/10:null};
    });
}
