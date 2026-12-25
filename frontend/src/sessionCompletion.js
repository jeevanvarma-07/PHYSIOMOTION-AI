// A confirmed final rep remains complete if the camera or UI pauses before
// the next animation frame. Observer trials keep their independent workflow.
export function canCompleteSession(motion, plan, trial, finalized = false) {
  return !trial && !finalized && !!motion &&
    motion.events.length >= plan.sets * plan.reps;
}
