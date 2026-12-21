import { templates } from "./motion.js";
import { cameraHint } from "./liveCue.js";

export const margin = 0.05;
export function jointStatus(p) {
  if (
    !p ||
    ![p.x, p.y, p.visibility].every(Number.isFinite) ||
    p.visibility < 0.65 ||
    p.visibility > 1
  )
    return "Hidden";
  const border = Math.min(p.x, p.y, 1 - p.x, 1 - p.y);
  if (border < 0) return "Outside";
  return border < margin - 1e-9 ? "Near edge" : "Visible";
}

// Setup only. Require a quiet interval, not just small changes between adjacent frames.
export class SetupCheck {
  reset() {
    this.since = null;
    this.last = null;
  }
  read(value, ms) {
    if (
      !Number.isFinite(value) ||
      !Number.isFinite(ms) ||
      value < 0 ||
      value > 180 ||
      ms < 0
    ) {
      this.reset();
      return 0;
    }
    if (
      this.last == null ||
      ms <= this.last ||
      ms - this.last > 350 ||
      Math.max(this.high, value) - Math.min(this.low, value) > 5
    ) {
      this.since = ms;
      this.high = this.low = value;
    }
    this.last = ms;
    this.high = Math.max(value, this.high);
    this.low = Math.min(value, this.low);
    return Math.min(1, (ms - this.since) / 700);
  }
}

export function setupView(plan, ps, reason, progress) {
  const labels = templates[plan.exercise].labels.split(" · ");
  const joints = labels.map((label, i) => ({
    label,
    state: ps ? jointStatus(ps[i]) : "Waiting",
  }));
  const problem = joints.find((j) => ["Outside", "Hidden"].includes(j.state));
  const edge = joints.find((j) => j.state === "Near edge");
  let hint;
  if (reason === "outside" || reason === "hidden")
    hint = problem
      ? "Bring the " + problem.label.toLowerCase() + " into clear view."
      : cameraHint(reason, plan);
  else if (reason) hint = cameraHint(reason, plan);
  else if (edge)
    hint = "Leave more space around the " + edge.label.toLowerCase() + ".";
  else if (progress === 1)
    hint = "Check the side and camera view with your therapist.";
  else hint = "Keep the starting position steady.";
  return { joints, progress, hint };
}
