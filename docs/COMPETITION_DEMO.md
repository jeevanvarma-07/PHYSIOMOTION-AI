# PhysioMotion AI | Three-minute competition demo

## 0:00–0:30 | Ask a question

“If the camera loses sight of my knee halfway through a repetition, what should the therapist see?”

Open Motion Lab as the demo therapist. Point to the assigned side, target angle and hold duration. Explain that a session keeps a link to the exact prescription used.

## 0:30–1:20 | Demonstrate the failure

Open Benchmark. Select Instant jump. The markers jump across the target and back without a physical repetition. The first two methods each record an extra rep in all 12 variations. The tracking gate rejects the jump.

Select Hidden joint. The simulator performs two movements per sequence, but one loses a joint. The software counts only the observable cycle. Point out the cost of that choice. A patient may have done more work than the camera can verify.

## 1:20–2:00 | Show the evidence

Clear filters. The counter with tracking checks matched the observable count in 120 of 120 synthetic sequences. Without those checks the same counter matched 96. Simple target crossings matched 36. These are variations on ten constructed scenarios, not 120 independent people.

The 204 simulated completed movements included 72 interruptions. Only 132 met the visibility rule. A missing observation cannot establish poor effort.

## 2:00–2:30 | Run the model locally

Choose Run model test. Read the false-detection count and median latency from the current device. The model sees empty generated frames. A zero result alone cannot establish whether it detects people. Use Print results for the selected view or Export full report for all 120 cases and the timing samples.

## 2:30–3:00 | Close the loop

Return to Motion Lab. Open an existing synthetic session and point out tracking loss, rep timing and the therapist review. If no session is available, show the plan and camera setup instead. Keep the exported report ready as an offline fallback.

**Closing line** — “We can show what the camera could verify, which plan applied, and where the evidence ran out.”

## If asked about accuracy

The counting tests use generated joint coordinates. They skip the camera model. The empty-scene test exercises the model without people. For human accuracy we still need independently annotated, held-out movements across people, cameras, sides, lighting and occlusion. Report angle error with availability and count error against both performed and observable reps.

## Optional observer trial
Before the presentation, use a consenting volunteer and an independent supervising observer. Open Benchmark → Webcam trial. Use the same side, view and thresholds for each repeated trial. Have the observer record the count before reveal, including zero-motion controls. Keep all attempts, including disagreements and failed camera setups. Report the number of trials with the mean absolute count error and frame coverage. Download results before navigating away. Do not present a single match as a population accuracy estimate.
