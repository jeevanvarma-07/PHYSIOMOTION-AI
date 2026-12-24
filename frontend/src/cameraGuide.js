import { jointStatus } from "./setupCheck.js";
import { templates } from "./motion.js";
import { scaleHint } from "./calibration.js";

// Guidance only. A single missed frame never supplies an angle or a rep.
export class CameraGuide {
  reset() {
    this.interrupted = false;
    this.pending = null;
    this.since = null;
  }
  read(m, frame, ps, w, h, scale, now) {
    const result = {};
    if (frame.reason && !frame.deferred) this.interrupted = true;
    if (!frame.reason && m.phase === "Ready") this.interrupted = false;
    if (this.interrupted && !frame.reason && m.phase === "Waiting for start")
      result.restart = true;

    const labels = templates[m.plan.exercise].labels.toLowerCase().split(" · ");
    if (frame.reason === "hidden") {
      const i = ps?.findIndex(p => jointStatus(p) === "Hidden");
      if (labels[i]) result.detail = "Bring the " + labels[i] + " into clear view.";
    }
    let hint = null;
    if (ps && (!frame.reason || frame.reason === "outside")) {
      const i = ps.findIndex(p => jointStatus(p) === "Outside");
      const j = i >= 0 ? i : ps.findIndex(p => jointStatus(p) === "Near edge");
      if (j >= 0) {
        const {x,y} = ps[j];
        const edges = [x,1-x,y,1-y];
        const edge = ["left","right","top","bottom"][edges.indexOf(Math.min(...edges))];
        const text = "Reframe the phone. The " + labels[j] + " is at the " + edge + " edge.";
        if (i >= 0) {
          result.detail = text;
          result.border = true;
        } else hint = text;
      } else if (scaleHint(ps,w,h,scale)) {
        hint = "Pause and check the phone distance against your starting view.";
      }
    }
    // Ignore brief excursions while a limb passes close to the edge.
    if (hint !== this.pending) {
      this.pending = hint;
      this.since = now;
    }
    if (hint && now - this.since >= 300) {
      result.advice = hint;
      result.border = true;
    }
    return result;
  }
}
