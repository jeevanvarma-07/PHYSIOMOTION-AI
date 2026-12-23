import { evaluate } from "./evaluation.js";
import { scoreTrials } from "./trialStats.js";

// Independent test vectors, never exercise prescriptions. Each row declares
// proximal, central and distal LEFT landmarks plus a synthetic angle sweep.
const knee=[23,25,27], hip=[11,23,25], shoulder=[23,11,13], elbow=[11,13,15], ankle=[25,27,31];
export const vectors={
  knee:[knee,90,160], kneeCurl:[knee,170,95], squat:[knee,174,132],
  heelSlide:[knee,118,74], standUp:[knee,92,171], wallSlide:[knee,169,122],
  chairSquat:[knee,170,100], hipLift:[hip,170,102], hipSide:[hip,172,140],
  march:[hip,94,68], hinge:[hip,168,119], sitHinge:[hip,89,60], legLift:[hip,170,137],
  shoulder:[shoulder,12,99], armLift:[shoulder,10,86], seatedReach:[shoulder,8,81],
  seatedSide:[shoulder,14,88], backReach:[shoulder,6,34], bentReach:[shoulder,12,70],
  bentSide:[shoulder,14,66], wallWalk:[shoulder,54,126], overhead:[shoulder,10,142],
  elbow:[elbow,168,58], elbowExtension:[elbow,65,166], curl:[elbow,172,62],
  straighten:[elbow,74,169], highExtension:[elbow,84,165], wallPress:[elbow,164,103],
  heelRaise:[ankle,93,118], toeRaise:[ankle,94,71],
};

export function sweep(exercise,side,width,height,mode) {
  const [ids,start,end]=vectors[exercise];
  const right=side==="Right", sign=Math.sign(end-start);
  const plan={exercise,side,origin:start+sign*5,target:end-sign*5,reps:2,sets:1};
  const frames=[];
  const size=Math.min(width,height);
  for(let i=0;i<115;i++){
    const t=i/25;
    let phase=Math.max(0,Math.min(1,(i-25)/25,(95-i)/25));
    if(mode==="shortfall") phase*=.5;
    const angle=start+(end-start)*phase;
    const lm=Array(33).fill(null);
    const [a,b,c]=ids.map(id=>id+Number(right));
    const p=(r,deg)=>({x:.5+(right?-1:1)*Math.cos(deg*Math.PI/180)*r*size/width,
      y:.48+Math.sin(deg*Math.PI/180)*r*size/height,visibility:.97});
    const axis=exercise==="knee" || exercise==="heelSlide"?180:270;
    lm[a]=p(.2,axis);
    lm[b]=p(0,0);
    lm[c]=p(ids===ankle ? .09:.17,axis+angle);
    if(mode==="occluded" && i>=54 && i<=62) lm[c].visibility=.15;
    frames.push({time:t,width,height,poses:[lm],referenceAngle:angle});
  }
  return {plan,frames,expected:mode==="complete"?1:0};
}

export function exerciseChecks() {
  return Object.keys(vectors).map(exercise=>{
    const results=[];
    for (const side of ["Left","Right"]) for(const [w,h] of [[720,1280],[1280,720]])
      for(const mode of ["complete","shortfall","occluded"]){
        const input=sweep(exercise,side,w,h,mode);
        const r=evaluate(input);
        results.push({side,width:w,height:h,mode,expected:r.expected,detected:r.current,
          accepted:r.accepted,frames:r.stats.frames,angleMAE:r.meanAbsoluteAngleError,
          hidden:r.stats.excluded.hidden || 0,
          passed:r.current===r.expected && r.referenceAnglesAccepted>0 &&
            r.meanAbsoluteAngleError<1e-6 && (mode!=="occluded" || r.stats.excluded.hidden===9)});
      }
    return {exercise,passed:results.filter(r=>r.passed).length,cases:results.length,results};
  });
}

export function byExercise(trials) {
  return Object.keys(vectors).map(exercise=>{
    const group=trials.filter(r=>r.exercise===exercise);
    const errors=group.map(r=>r.startError).filter(Number.isFinite);
    return {exercise,left:scoreTrials(group.filter(r=>r.side==="Left")),
      right:scoreTrials(group.filter(r=>r.side==="Right")),counts:scoreTrials(group),
      references:errors.length,startMAE:errors.length ? errors.reduce((s,e)=>s+Math.abs(e),0)/errors.length : null};
  });
}
