// Offline regression harness. Inputs contain timestamps, arrays of MediaPipe
// normalized poses and independently supplied reference counts. No video.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  evaluate,
  fixture,
  benchmark,
  evaluateBatch,
} from "./src/evaluation.js";
export { evaluate, fixture };
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  if (process.argv[2] === "--suite")
    console.log(JSON.stringify(benchmark(), null, 2));
  else if (process.argv[2] === "--batch")
    console.log(
      JSON.stringify(
        evaluateBatch(JSON.parse(readFileSync(process.argv[3], "utf8"))),
        null,
        2,
      ),
    );
  else if (process.argv[2])
    console.log(
      JSON.stringify(
        evaluate(JSON.parse(readFileSync(process.argv[2], "utf8"))),
        null,
        2,
      ),
    );
  else {
    console.log(
      "Synthetic engineering cases only. Counts refer to fully observable cycles.",
    );
    console.table(
      [
        "normal",
        "partial",
        "hidden",
        "absent",
        "crowd",
        "outside",
        "short",
        "jump",
      ].map((name) => {
        const { expected, threshold, previous, current, accepted, stats } =
          evaluate(fixture(name));
        return {
          name,
          expected,
          threshold,
          previous,
          current,
          accepted,
          total: stats.frames,
        };
      }),
    );
  }
}
