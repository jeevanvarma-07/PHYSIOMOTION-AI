import { SetupCheck, jointStatus, setupView, margin } from "./setupCheck.js";
import { templates } from "./motion.js";

const median=values=>{
  const a=[...values].sort((a,b)=>a-b);
  return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2;
};
const distance=(a,b,w,h)=>Math.hypot((a.x-b.x)*w,(a.y-b.y)*h)/Math.min(w,h);

export function framingHint(plan,ps,reason) {
  if (!ps || (reason && !["outside","short"].includes(reason))) return null;
  const labels=templates[plan.exercise].labels.toLowerCase().split(" · ");
  for (const [i,p] of ps.entries()) {
    if(!["Outside","Near edge"].includes(jointStatus(p))) continue;
    const edge=p.x<margin?"left":p.x>1-margin?"right":p.y<margin?"top":"bottom";
    return "The "+labels[i]+" is at the "+edge+" edge. Reframe it inside the dashed line.";
  }
  if(reason==="short") return "Move the camera closer or adjust its angle so the "+labels.join(", ")+" are separated.";
  return null;
}

// Advisory only. Projected body width varies with anatomy and perspective.
export function viewHint(plan,lm,w,h) {
  const pts=[11,12,23,24].map(i=>lm?.[i]);
  if(pts.some(p=>jointStatus(p)!=="Visible" || p.visibility<.8)) return null;
  const [ls,rs,lh,rh]=pts;
  const torso=(distance(ls,lh,w,h)+distance(rs,rh,w,h))/2;
  if(torso<.15) return null;
  const ratio=(distance(ls,rs,w,h)+distance(lh,rh,w,h))/(2*torso);
  if(templates[plan.exercise].view==="Side" && ratio>.55)
    return "Check the side view. Place the camera beside the assigned side.";
  if(templates[plan.exercise].view==="Front" && ratio<.22)
    return "Check the front view. Center both shoulders and hips in the preview.";
  return null;
}

export class Calibration {
  stability=new SetupCheck();
  samples=[];
  reset() {
    this.stability.reset();
    this.samples=[];
  }
  read(plan,ps,frame,w,h,ms) {
    const view=setupView(plan,ps,frame.reason,0);
    const hint=framingHint(plan,ps,frame.reason);
    if (!ps || frame.reason || !Number.isFinite(frame.value) ||
        view.joints.some(j=>j.state!=="Visible") || !(w>0 && h>0)) {
      this.reset();
      return {...view,hint:hint || view.hint};
    }
    const first=this.samples[0];
    const shifted=first && (first.w!==w || first.h!==h ||
      ps.some((p,i)=>distance(p,first.ps[i],w,h)>.04));
    if (shifted) this.reset();
    const progress=this.stability.read(frame.value,ms);
    if (!progress) this.samples=[];
    this.samples.push({ms,w,h,ps:ps.map(({x,y})=>({x,y})),angle:frame.value,
      scale:distance(ps[0],ps[1],w,h)+distance(ps[1],ps[2],w,h)});
    this.samples=this.samples.filter(s=>ms-s.ms<=1100).slice(-160);
    view.progress=Math.min(progress,this.samples.length/5);
    if (shifted) view.hint="Steady the camera and hold the starting position.";
    if (view.progress===1) {
      const angles=this.samples.map(s=>s.angle);
      const start=median(angles);
      view.baseline={angle:Math.round(start*10)/10,
        spread:Math.round((Math.max(...angles)-Math.min(...angles))*10)/10,
        frames:angles.length};
      view.scale=median(this.samples.map(s=>s.scale));
      view.outsideStart=templates[plan.exercise].sign*(start-plan.origin)>1e-9;
      view.hint=view.outsideStart ? "Start boundary not reached. Check the camera view and assigned range with your therapist."
        : "Confirm the side and camera view.";
    }
    return view;
  }
}

export function scaleHint(ps,w,h,reference) {
  if(!ps || !reference) return null;
  const ratio=(distance(ps[0],ps[1],w,h)+distance(ps[1],ps[2],w,h))/reference;
  return ratio<.65 || ratio>1.45 ? "Framing changed. Pause and check camera distance and view." : null;
}
