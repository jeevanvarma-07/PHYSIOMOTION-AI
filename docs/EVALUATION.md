# Measuring tracking reliability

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
