import test from "node:test";
import assert from "node:assert/strict";
import { retryDelivery } from "./src/delivery.js";

test("a lost response retries until confirmed", async () => {
  let calls = 0;
  const delays = [];
  const result = await retryDelivery(async () => {
    if (++calls === 1) throw new TypeError("disconnected");
    if (calls === 2) throw new DOMException("timeout", "TimeoutError");
    return { id: 17 };
  }, ms => delays.push(ms));
  assert.deepEqual(result, { id: 17 });
  assert.deepEqual(delays, [800, 2400]);
});

test("a persistent outage stops after three attempts", async () => {
  for (const status of [502, 503, 504]) {
    let calls = 0;
    const error = Object.assign(Error("gateway"), {status});
    await assert.rejects(retryDelivery(() => { calls++; throw error; }, () => {}), error);
    assert.equal(calls, 3);
  }
});

test("never retry plan, account, conflict or rate-limit errors", async () => {
  for (const status of [400, 401, 403, 409, 429]) {
    const error = Object.assign(Error("denied"), {status});
    await assert.rejects(retryDelivery(() => { throw error; }, () => assert.fail()), error);
  }
});
