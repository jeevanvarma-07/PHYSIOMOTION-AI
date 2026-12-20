import test from "node:test";
import assert from "node:assert/strict";
import { nextVisit } from "./src/scheduleDate.js";

test("flexible plans have no due date", () => {
  assert.equal(nextVisit({}), null);
});
test("weekly schedule respects start and local calendar boundaries", () => {
  const now = new Date(2026, 11, 27, 23, 59);
  const plan = { weekdays: "17", start: "2026-12-01" };
  assert.equal(nextVisit(plan, now).today, true);
  plan.start = "2026-12-29";
  const next = nextVisit(plan, now);
  assert.equal(next.today, false);
  assert.deepEqual(next.date, new Date(2027, 0, 3, 12));
});
