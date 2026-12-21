// Local webcam diagnostic. No fake streams, recordings, screenshots or patient login.
import { chromium } from "playwright";
import { resolve } from "node:path";
const root = "http://127.0.0.1:8000";
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const ctx = await browser.newContext();
  await ctx.grantPermissions(["camera"], { origin: root });
  const page = await ctx.newPage();
  await page.route(root + "/vision_bundle.mjs", (route) =>
    route.fulfill({
      path: resolve("node_modules/@mediapipe/tasks-vision/vision_bundle.mjs"),
      contentType: "application/javascript",
    }),
  );
  await page.route(root + "/", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Webcam check</title>",
    }),
  );
  for (const name of ["tracking", "motion", "setupCheck", "liveCue"]) {
    await page.route(root + "/" + name + ".js", (route) =>
      route.fulfill({
        path: resolve("src/" + name + ".js"),
        contentType: "application/javascript",
      }),
    );
  }
  await page.goto(root);
  console.log(
    JSON.stringify(
      await page.evaluate(async () => {
        const { FilesetResolver, PoseLandmarker } =
          await import("/vision_bundle.mjs");
        const { TrackingGate } = await import("/tracking.js");
        const { SetupCheck } = await import("/setupCheck.js");
        const checks = ["knee", "elbow", "shoulder"].flatMap((exercise) =>
          ["Left", "Right"].map((side) => ({
            gate: new TrackingGate({ exercise, side }),
            setup: new SetupCheck(),
            result: {
              exercise,
              side,
              accepted: 0,
              stable: false,
              excluded: {},
            },
          })),
        );
        const files = await FilesetResolver.forVisionTasks("/wasm");
        const model = await PoseLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: "/pose.task" },
          runningMode: "VIDEO",
          numPoses: 2,
        });
        let stream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
          const v = document.createElement("video");
          v.muted = true;
          v.srcObject = stream;
          await Promise.race([
            v.play(),
            new Promise((_, reject) =>
              setTimeout(() => reject(Error("No video after 8 seconds")), 8000),
            ),
          ]);
          const c = document.createElement("canvas");
          c.width = 64;
          c.height = 48;
          const g = c.getContext("2d", { willReadFrequently: true });
          const summary = {
            camera: stream.getVideoTracks()[0].label,
            width: v.videoWidth,
            height: v.videoHeight,
            frames: 0,
            changing: 0,
            onePerson: 0,
            multiple: 0,
          };
          let last = -1,
            prior;
          const elapsed = [];
          const begin = performance.now();
          while (performance.now() - begin < 6000) {
            await new Promise((r) => setTimeout(r, 4));
            if (v.readyState < 2 || v.currentTime === last) continue;
            last = v.currentTime;
            summary.frames++;
            g.drawImage(v, 0, 0, 64, 48);
            const pixels = g.getImageData(0, 0, 64, 48).data;
            if (prior) {
              let diff = 0;
              for (let i = 1; i < pixels.length; i += 4)
                diff += Math.abs(pixels[i] - prior[i]);
              if (diff / (64 * 48) > 1) summary.changing++;
            }
            prior = pixels;
            const now = performance.now();
            const { landmarks } = model.detectForVideo(v, now);
            elapsed.push(performance.now() - now);
            for (const { gate, setup, result } of checks) {
              const { value, reason } = gate.read(
                landmarks,
                v.videoWidth,
                v.videoHeight,
                now / 1000,
              );
              if (value != null) result.accepted++;
              else result.excluded[reason] = (result.excluded[reason] || 0) + 1;
              if (setup.read(value, now) === 1) result.stable = true;
            }
            if (landmarks.length > 1) summary.multiple++;
            if (landmarks.length !== 1) continue;
            summary.onePerson++;
          }
          elapsed.sort((a, b) => a - b);
          return {
            ...summary,
            protocol:
              "Unlabelled camera preflight only. No reference count or angle.",
            checks: checks.map((check) => check.result),
            medianMs: elapsed.length
              ? (elapsed[Math.floor(elapsed.length / 2)] +
                  elapsed[Math.floor((elapsed.length - 1) / 2)]) /
                2
              : null,
            p95Ms: elapsed[Math.ceil(0.95 * elapsed.length) - 1] ?? null,
          };
        } finally {
          stream?.getTracks().forEach((t) => t.stop());
          model.close();
        }
      }),
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
