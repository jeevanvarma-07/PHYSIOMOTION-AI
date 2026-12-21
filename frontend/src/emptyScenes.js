import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";

export async function testEmptyScenes(signal, progress) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 480;
  const context = canvas.getContext("2d");
  const files = await FilesetResolver.forVisionTasks("/wasm");
  signal.throwIfAborted();
  const model = await PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: "/pose.task" },
    runningMode: "VIDEO",
    numPoses: 2,
  });
  const samples = [];
  try {
    for (let i = -5; i < 30; i++) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      signal.throwIfAborted();
      const pattern = i < 10 ? "dark" : i < 20 ? "light" : "stripes";
      context.fillStyle = pattern === "dark" ? "#101010" : "#eeeeee";
      context.fillRect(0, 0, 640, 480);
      if (pattern === "stripes") {
        context.fillStyle = "#333333";
        for (let x = 0; x < 640; x += 40)
          context.fillRect(x + (i % 20), 0, 16, 480);
      }
      const start = performance.now();
      const result = model.detectForVideo(canvas, start);
      const ms = performance.now() - start;
      if (i >= 0) {
        samples.push({ pattern, ms, people: result.landmarks.length });
        progress(i + 1);
      }
    }
  } finally {
    model.close();
  }
  const sorted = samples.map((x) => x.ms).sort((a, b) => a - b);
  return {
    protocol:
      "Pose Lite · 640x480 · empty synthetic frames · 5 warmups excluded",
    samples,
    falseFrames: samples.filter((x) => x.people > 0).length,
    medianMs: (sorted[14] + sorted[15]) / 2,
    p95Ms: sorted[28],
  };
}
