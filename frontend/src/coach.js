import { correction } from "./formCheck.js";
import { liveCue } from "./liveCue.js";

export class SetRest {
  constructor() {
    this.seconds = 0;
    this.left = 0;
  }
  begin(plan, count, now) {
    if (!this.seconds || !count || count % plan.reps || count >= plan.sets * plan.reps) return false;
    this.until = now + this.seconds * 1000;
    this.left = this.seconds;
    return true;
  }
  tick(now) {
    this.left = Math.max(0, Math.ceil((this.until - now) / 1000));
    return this.left;
  }
  pause(now) {
    if (this.left) this.remaining = Math.max(0, this.until - now);
  }
  resume(now) {
    if (this.left) this.until = now + this.remaining;
  }
}

// Evaluate after the posture monitor has accepted or discarded the candidate.
export class Coach {
  constructor(output) {
    this.output = output;
    this.reset();
  }
  reset() {
    this.previous = "";
    this.pending = "";
    this.last = -Infinity;
    this.quietUntil = 0;
  }
  speak(text, now, protect = 0) {
    this.output(text);
    this.quietUntil = now + protect;
    this.last = now;
  }
  update(m, before, reason, form, guidance, rest, now) {
    const { reps, sets } = m.plan;
    const count = m.events.length;
    if (count > before && count <= reps * sets) {
      const number = (count - 1) % reps + 1;
      const ending = count === reps * sets ? ". Target reached. Stop to review."
        : rest ? ". Rest for " + rest + " seconds."
        : number === reps ? ". Set complete." : ".";
      this.reset();
      this.previous = "Ready";
      this.speak(number + ending, now, 850);
      return;
    }
    if (count >= reps * sets) return;
    const cue = liveCue(m, reason, form, guidance);
    const warning = cue.kind === "check";
    const urgent = !!form?.rejected || m.phase === "Incomplete";
    const message = form?.rejected === "form" && !reason
      ? "Rep not counted. " + correction(m.plan)
      : warning ? (cue.title === "Rep not counted" && !cue.detail.startsWith("Rep not counted")
        ? "Rep not counted. " : "") + (cue.title === "Above planned speed" ? "Check your pace." : cue.detail)
      : ({ Ready: "Ready", "Hold at target": "Hold", "Target reached": "Return",
          "Waiting for start": "Return to the start position." })[cue.title];
    if (this.pending !== message) {
      this.pending = message;
      this.since = now;
    }
    if (!message) {
      if (!warning && m.phase === "Moving") this.previous = "";
      return;
    }
    if (this.previous === message && (!warning || now - this.last < 8000)) return;
    const delay = urgent ? 0 : warning ? 350 : m.phase === "Waiting for start" ? 1200 : 0;
    if (now - this.since < delay) return;
    if (!urgent && now < this.quietUntil && !["Hold", "Return"].includes(message)) return;
    if (warning && !urgent && now - this.last < 1400) return;
    this.previous = message;
    // Let corrections finish before Ready. Counts still have priority.
    this.speak(message, now, urgent ? Math.min(5400, 320 * message.split(" ").length) : 0);
  }
}

// Only use installed English voices. No fallback to a network voice.
export function voiceOutput(host, unavailable) {
  const native = host.navigator.userAgent.includes("PMCoach/1");
  const synth = host.speechSynthesis;
  let active;
  const stop = () => {
    try {
      if (native) host.prompt("PMCoach/1", "");
      else if (active) {
        active.onerror = null;
        synth.cancel();
      }
    } catch { /* The page may already be closing. */ }
    active = null;
  };
  function say(text) {
    try {
      if (native) {
        if (host.prompt("PMCoach/1", text) !== "ok") unavailable();
        return;
      }
      const voice = synth?.getVoices().find(v => v.localService && /^en(-|_|$)/i.test(v.lang));
      if (!voice) return unavailable();
      stop();
      active = new host.SpeechSynthesisUtterance(text);
      active.voice = voice;
      active.lang = voice.lang;
      active.onerror = unavailable;
      synth.speak(active);
    } catch { unavailable(); }
  }
  return { say, stop };
}
