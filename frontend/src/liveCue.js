import { secondChecks, movementLabel } from "./movementMonitor.js";
import { checks, correction } from "./formCheck.js";
import { templates } from "./motion.js";

export function cameraHint(reason, plan) {
  const template = templates[plan.exercise];
  switch (reason) {
    case "crowd":
      return "Keep only one person in view.";
    case "absent":
      return template.view === "Side"
        ? "Return to view with your " + plan.side.toLowerCase() + " side toward the phone."
        : "Return to view facing the phone.";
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
export function liveCue(m, reason, form, guidance) {
  const p = m.plan,
    count = m.events.length;
  const cue = (title, detail, kind = "motion") => ({ title, detail, kind });
  if (count >= p.sets * p.reps)
    return cue(
      "Target count reached",
      "Stop the session to review your reps.",
      "done",
    );
  if (form?.startIssue) return cue("Check the start",form.startIssue,"check");
  if (reason || (m.value == null && !form?.rejected))
    return cue(
      "Tracking unavailable",
      guidance?.detail || cameraHint(reason || "recovering", p),
      "check",
    );
  if (form?.rejected === "movement")
    return cue(movementLabel(p) + " unclear", "Rep not counted. " + templates[p.exercise].cue, "check");
  if (form?.rejected === "both")
    return cue("Rep not counted", checks[p.exercise].label + " and " + secondChecks[p.exercise].label.toLowerCase() + " exceeded their limits. Return to the start.", "check");
  if (form?.rejected === "extra")
    return cue(secondChecks[p.exercise].label, "Rep not counted. Return to the start and check your " + secondChecks[p.exercise].view + ".", "check");
  if (form?.missing==="direction")
    return cue("Rep not counted", "Direction unclear. Check your camera view and facing direction.", "check");
  if (form?.missing)
    return cue(form.waiting ? "Hold the start position" : "Rep not counted",
      "Show " + (form.missing==="torso" ? "your torso" : form.missing==="extra" ? secondChecks[p.exercise].view : checks[p.exercise].view) + " clearly. Wait for Ready.", "check");
  if (form?.rejected === "form")
    return cue(checks[p.exercise].label, "Rep not counted. Return to the start. " + correction(p), "check");
  if (form?.rejected === "torso")
    return cue("Torso change", "Rep not counted. Return to the start and check your torso angle.", "check");
  if (form?.rejected === "unseen" || form?.waiting)
    return cue(form.waiting ? "Hold the start position" : "Rep not counted",
      "Show " + checks[p.exercise].view + (p.trunkLimit ? " and your torso" : "") + " clearly. Wait for Ready.", "check");
  if (guidance?.restart)
    return cue("Tracking restored", "Return to your start position. Wait for Ready before the next rep.", "check");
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
  if (guidance?.advice && ["Ready", "Waiting for start", "Moving"].includes(m.phase))
    return cue("Check framing", guidance.advice, "check");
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
