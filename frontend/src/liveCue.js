import { checks } from "./formCheck.js";
import { templates } from "./motion.js";

export function cameraHint(reason, plan) {
  const template = templates[plan.exercise];
  switch (reason) {
    case "crowd":
      return "Keep only one person in view.";
    case "absent":
      return "Face the camera as shown. Add light and keep the assigned joints in view.";
    case "short":
      return "Move the phone closer or adjust the view to separate the highlighted joints.";
    case "gap":
      return "Camera frames are arriving slowly. Pause if this repeats.";
    case "recovering":
      return "Checking for a stable view.";
    case "jump":
      return "Waiting for the joint markers to settle.";
    default:
      return (
        "Keep these joints visible: " + template.labels.toLowerCase() + "."
      );
  }
}

// Presentation only. Never mutate the counter, tracking gate or plan.
export function liveCue(m, reason, form) {
  const p = m.plan,
    count = m.events.length;
  const cue = (title, detail, kind = "motion") => ({ title, detail, kind });
  if (count >= p.sets * p.reps)
    return cue(
      "Target count reached",
      "Stop the session to review your reps.",
      "done",
    );
  if (reason || m.value == null)
    return cue(
      "Tracking unavailable",
      cameraHint(reason || "recovering", p),
      "check",
    );
  if (m.rep && form?.flagged)
    return cue(checks[p.exercise].label, "The highlighted angle changed. Check with your therapist.", "check");
  if (
    m.rep &&
    p.trunkLimit &&
    m.tilt != null &&
    m.startTilt != null &&
    Math.abs(m.tilt - m.startTilt) > p.trunkLimit
  )
    return cue(
      "Torso change",
      "Above " + p.trunkLimit + "°. Check with your therapist.",
      "check",
    );
  if (m.rep && p.speed && Math.abs(m.speed) > p.speed)
    return cue(
      "Above planned speed",
      "Speed ceiling " + p.speed + " °/s. Check your pace.",
      "check",
    );
  if (m.rep && form?.unavailable)
    return cue("Form check unavailable", "Show " + checks[p.exercise].view + " clearly from the start of the next rep.", "check");
  const start = "Start boundary " + p.origin + "°";
  switch (m.phase) {
    case "Ready":
      return cue("Ready", "Target " + p.target + "°");
    case "Moving":
      return cue("Rep in progress", "Target " + p.target + "°");
    case "Holding": {
      if (!p.hold) return cue("Checking target", p.target + "° boundary");
      const remaining = Math.max(0, p.hold - (m.last - m.since));
      return cue(
        "Hold at target",
        (Math.ceil(remaining * 10) / 10).toFixed(1) + " s remaining",
      );
    }
    case "Target reached":
      return cue("Target reached", "Return to the start position.");
    case "Returning":
      return cue("Returning to start", start);
    case "Incomplete":
      return cue(
        "Rep not counted",
        "The target or hold was incomplete.",
        "check",
      );
    default:
      return cue("Waiting for start", start);
  }
}
