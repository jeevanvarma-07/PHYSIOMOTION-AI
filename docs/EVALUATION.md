# Measuring tracking reliability

## Version 0.11.0 evidence

**No human accuracy estimate is available.** Separate the following evidence in any presentation.

1. The existing 1,200 generated replays check tracking and rep logic. The new suite adds 360 generated cases. Each movement has a separately declared landmark triplet and test angle range. Both sides and two frame shapes cover a complete cycle, a short attempt and an occluded joint. All 360 passed. These fixtures bypass the pose detector. Their angles are arbitrary testing inputs.
2. The [illustration diagnostic](guide-validation.csv) runs the packaged model on all 30 original animated guides. The diagnostic samples every fifth frame of each 120-frame clip at its midpoint, with a fresh video detector per clip. It assumes the right side for profile illustrations and the left for front views. It compares accepted projected angles to the intended drawn joints using the cosine rule. The drawn figures and assumed side are imperfect references.
3. Of 720 illustrated frames, 226 had one detected pose. The gate accepted 50 across nine guides. Of the 670 rejected frames, 488 had no detected pose, 134 had low visibility, 31 were recovering, 11 had short segments and six had multiple poses. Twenty-one guides had no accepted frames. Blank angle errors mean no estimate. Supported straight leg lift had one accepted frame with 56.32 degrees of error. Do not generalize the accepted subset to people or change thresholds to fit the artwork.
4. Benchmark → Webcam trial records a supervised count before revealing the app count. For an optional static angle comparison, independently measure the same projected three-point included angle during the initial hold. Record it before Start, then enter it after stopping. Leave it blank when unavailable. The assigned start angle is not a reference measurement. The export separates left and right count scores, accepted coverage and absolute start-angle errors by movement. Dynamic angle and compensation accuracy require separately annotated references. Export before leaving Benchmark.

To reproduce the illustration diagnostic, build frontend, make Python with Pillow and imageio-ffmpeg available via GUIDE_PYTHON or the project virtual environment and run node guide-check.mjs in frontend with Playwright and Edge installed. It uses intercepted local requests, reads the compiled guides and writes docs/guide-validation.csv. No webcam is opened.

Run `node evaluate.mjs` in frontend to reproduce eight synthetic knee sequences. The reference is a count of fully observable cycles. An interrupted cycle is deliberately excluded even when the simulated limb completes the movement.

| Synthetic input | Expected | Target crossings | Earlier state machine | Guarded state machine | Frames accepted |
|---|---:|---:|---:|---:|---:|
| Two complete cycles | 2 | 2 | 2 | 2 | 170/175 |
| One partial cycle | 1 | 1 | 1 | 1 | 170/175 |
| Low visibility | 1 | 2 | 1 | 1 | 163/175 |
| Person missing | 1 | 2 | 1 | 1 | 163/175 |
| Second person | 1 | 2 | 1 | 1 | 163/175 |
| Joint outside frame | 1 | 2 | 1 | 1 | 163/175 |
| Collapsed segment | 1 | 2 | 2 | 1 | 163/175 |
| Instant position change | 0 | 1 | 1 | 0 | 36/55 |

All three methods share basic angle and visibility checks. The previous state machine uses the same counting logic without the new frame gate. Recovery takes at least 200 ms. These deliberately constructed cases test specific failure paths. They cannot estimate accuracy on people.

## Independent replay

Use `node evaluate.mjs path-to-local-record.json` with an authorized, de-identified recording outside Git. Keep clinical recordings out of this engineering preview. Each JSON record contains the following fields.

- `plan` holds exercise (knee, elbow or shoulder), side (Left or Right), origin and target in degrees, sets, reps and optional hold in seconds.
- `expected` is the independently annotated number of fully visible cycles.
- `frames` is an ordered array. Each frame has time in seconds from zero, width, height and poses. Each pose contains 33 normalized MediaPipe points with x, y and visibility. An empty poses array represents loss. Optional referenceAngle is the independently measured included angle in degrees.

The command prints counts and absolute errors in threshold, previous, current order. It also reports accepted frames and mean absolute angle error on accepted frames with reference angles. A null error means no usable reference angles. This comparison evaluates raw projected angles on accepted frames. Save separate reference counts of actual physical cycles to quantify missed movement during occlusion.

## Interpretation

The torso value is the largest absolute change from the rep start in projected shoulder-to-hip inclination. Side views use the selected side. Front views use the midpoint of each pair. Missing torso data during a rep makes that reading unavailable. A therapist can choose a review threshold. Crossing it never invalidates a rep, assigns a diagnosis or changes the plan.

The personal baseline uses earlier sessions with the same patient, plan revision, algorithm and model within the selected dates. Only sessions whose latest review is Approved contribute. The reference for each measure is the median of available session medians. A single reference session offers a comparison but says little about variation.

Before claiming real-world accuracy, freeze the gates and independently label held-out sequences across participants, views, devices, lighting and occlusion. Report count error, missing time, accepted frames, angle error and timing together.

## Reproducible competition benchmark

From frontend, run `node evaluate.mjs --suite` or open Benchmark as a therapist. The full JSON export includes all cases even when filters are active. Print results uses the active selection. The CLI runs only the landmark suite.

Each of ten scripted conditions runs across knee, elbow and shoulder, both sides and two frame sizes (640 × 480 and 480 × 640). Frames are spaced at 25 Hz with a half-second interruption in the delay case. A partial attempt stops short. An instant jump represents a marker fault with zero actual cycles. The jitter case adds a deterministic sine wave with 3° amplitude. These are repeated variations of the same scripts. Perfect agreement here cannot predict performance on new people.

| Method | Exact observable counts | Mean absolute count error per sequence |
| --- | ---: | ---: |
| Target crossings | 36/120 | 0.75 |
| Rep counter alone | 96/120 | 0.20 |
| Counter with tracking gate | 120/120 | 0.00 |

The guard accepted 18,288 of 19,560 frames. Mean absolute error of the projected angle against the generated angle was 0.21° across accepted frames. Most generated coordinates have no noise. This measures geometry and injected perturbations only. The simulator completed 204 physical cycles. With 72 interrupted cycles excluded, the observable count was 132. The guarded counter recorded 132. The prescribed two-rep cap also applies in the replay. Count agreement cannot establish correct event timing.

Run model test loads the same local pose asset as the camera view in video mode. It discards five warm-ups and times 10 dark, 10 light and 10 striped frames. The report records every measured call, the median and the nearest-rank 95th percentile. These inputs do not exercise human landmark detection under motion. Timing varies with system load.

## Evaluate a labelled batch

Run `node evaluate.mjs --batch path-to-trials.json` in frontend. Use an array of replay records in the schema above. Add `performed` to each record for independently counted complete physical cycles, including occluded ones. Keep `expected` for the observable count. Use de-identified authorized reference inputs outside the repository. Never include patient identifiers or raw video.

The batch report gives count errors against observable cycles, physical count mean absolute error for the gated counter, labelled and accepted angle counts, and a frame-weighted absolute angle error. Trials without accepted reference angles contribute no angle measurements. Review rejected frames alongside errors. The tool cannot verify independence of annotations.

## Live webcam trials
The observer counts full cycles during active time using the agreed boundaries, including movements lost by tracking. Stop trial closes the camera before count entry. There is no prescribed count limit. For each trial the signed difference is app count minus observer count. The report averages absolute differences across trials and weights coverage by processed frames. A count match can mask offsetting errors. Inference timing excludes rendering. This workflow does not measure joint angle error. A separate synchronized angle reference would be required.
