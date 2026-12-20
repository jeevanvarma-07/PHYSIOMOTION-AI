import test from "node:test";
import assert from "node:assert/strict";
import { attendance } from "./src/attendance.js";
const now = new Date(2026, 11, 20, 17);
const plan = {
  id: 1,
  created: "2026-12-01T12:00:00",
  data: { start: "2026-12-01", weekdays: "1234567" },
};
test("14 local dates include today and separate a missing record from a pending exercise", () => {
  const result = attendance([plan], [], now);
  assert.deepEqual(result.counts, { saved: 0, due: 1, missing: 13 });
  assert.equal(result.days.at(-1).date.getDate(), 7);
});
test("retries use best single attempt, with zero reps distinct from no record", () => {
  const saved = "2026-12-20T10:00:00";
  const sessions = [1, 4, 2].map((reps) => ({ plan: 1, saved, reps }));
  sessions.push({ plan: 2, saved, reps: 0 }, { plan: 3, saved, reps: 5 });
  const result = attendance([plan, { ...plan, id: 2 }], sessions, now);
  assert.deepEqual(result.counts, { saved: 2, due: 0, missing: 26 });
  assert.deepEqual(
    result.days[0].rows.map((r) => r.reps),
    [4, 0],
  );
});
test("exclude flexible plans, pre-assignment days, future starts and unscheduled saves", () => {
  const flexible = { ...plan, data: { ...plan.data, weekdays: "" } };
  const future = { ...plan, data: { ...plan.data, start: "2026-12-21" } };
  const current = {
    ...plan,
    created: "2026-12-17T23:00:00",
    data: { ...plan.data, weekdays: "6" },
  };
  const result = attendance(
    [flexible, future, current],
    [{ plan: 1, saved: now, reps: 1 }],
    now,
  );
  assert.deepEqual(result.counts, { saved: 0, due: 0, missing: 1 });
  assert.equal(result.days[0].date.getDate(), 19);
});
