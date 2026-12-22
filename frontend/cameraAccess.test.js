import test from "node:test";
import assert from "node:assert/strict";
import { cameraMessage } from "./src/cameraAccess.js";

test("permission help matches the platform", () => {
  for (const name of ["NotAllowedError","SecurityError"]) {
    assert.match(cameraMessage({name},true),/Android Settings/);
    assert.match(cameraMessage({name}),/site permissions/);
  }
});
test("camera errors explain the recovery action without exposing driver output", () => {
  for (const [name, expected] of Object.entries({
    NotFoundError:/Connect a camera/, OverconstrainedError:/default camera/,
    NotReadableError:/other apps/, AbortError:/other apps/, Disconnected:/disconnected/,
    Background:/left the app/, Stalled:/frames stopped/, Opening:/timed out/,
    Loading:/tracker/, Unsupported:/HTTPS/, Unexpected:/Reconnect/,
  })) {
    const message = cameraMessage({name,message:"private-camera-id"});
    assert.match(message,expected);
    assert.ok(!message.includes("private-camera-id"));
  }
});
