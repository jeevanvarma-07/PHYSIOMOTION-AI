import test from "node:test";
import assert from "node:assert/strict";
import { canCompleteSession } from "./src/sessionCompletion.js";

test("confirmed final rep completes after camera interruption and draft recovery", () => {
  const plan = { sets: 2, reps: 3 };
  const motion = { events: Array(6).fill({}), phase: "Tracking unavailable" };
  assert.equal(canCompleteSession(motion, plan, false), true);
  // A recovered draft may carry an earlier ended timestamp.
  assert.equal(canCompleteSession({ ...motion, ended: "earlier-draft-time" }, plan, false), true);
  assert.equal(canCompleteSession({ ...motion, events: motion.events.slice(0, 5) }, plan, false), false);
  assert.equal(canCompleteSession(motion, plan, true), false);
  assert.equal(canCompleteSession(motion, plan, false, true), false);
});
