# Initial engineering increment

## Persistent offline login and account switching 0.24.0

Offline sessions now remain signed in across normal app restarts for 30 days. The account control is labelled “Switch account / sign out” and returns to the login screen so another existing account can sign in.

## Final rep and camera interruption 0.23.0

If the camera disconnects immediately after the final accepted rep, the session now opens the results screen. The patient can review feedback and save the confirmed count.

## Patient directory sorting 0.22.0

Therapists can sort the patient directory by name, recently added or body area while keeping search and selection in place.

## Therapist adherence trend 0.21.0

Weekly progress now includes a four-week adherence view. Each bar shows the recorded percentage for scheduled exercise days, with missing data labelled clearly.

## Daily routine and completion 0.20.0

Completing the assigned rep count now opens results automatically. Patients can finish their feedback and save, then see the next due exercise in today’s routine. The voice coach announces the next exercise when enabled. Recovery graphs show how many plotted sessions have a value.


## Voice coaching and rest 0.19.0

Turn on voice in camera setup to hear the exercise instructions. The coach counts accepted reps, calls out corrections and announces when to return. For multiple sets, choose a rest interval before starting. The timer excludes rest from exercise time and suspends pose analysis until the break ends.

## Starting position and direction 0.18.0

Start and Resume now require the assigned start boundary and stable posture readings. Setup shows observed and assigned angles together. Thirteen movements also check the direction of travel. Older drafts retain their previous counting rules.

## Simultaneous posture checks 0.17.0

New sessions check two posture signals at once across all 30 exercises. Camera setup lists each signal and blocks Start when either is missing. The app checks movement at the target and on return. Reports separate single and simultaneous changes, unclear movement and missing posture measurements.

## Posture checks 0.16.0

New sessions now check posture before adding a repetition. A live cue explains why an attempt did not count. The patient summary and therapist tracking record show separate totals for form changes, torso changes and attempts the camera could not verify.

## Slow movement tracking 0.15.0

The skeleton now smooths small changes in visible joint positions. New sessions use counter v4 to filter isolated angle spikes during slow movements and recognize a steady measurement exactly on the assigned boundary. Resumed drafts keep their original counter.

## Camera guidance 0.14.0

When a person leaves the picture, the app reminds them which side to show. Once the camera finds them, it asks them to return to the starting position. A dashed guide appears when a joint leaves the frame or stays near an edge.

## Tracking continuity 0.13.0

The camera checks for fresh video frames where the browser supports it. A brief drop in confidence at one joint can leave a rep in progress when the other two joints stay visible. The app excludes that frame from measurements. Longer interruptions and uncertain endpoints still reset the rep. Saved drafts retain their original counter version.

## First session and camera setup 0.12.0

Added a first-session walkthrough and illustrated phone placement. Camera capture requests 640×480 at 30 fps as preferences. Slower streams and tracking loss show actionable guidance.

## Camera calibration 0.11.0

Added personal camera baselines, framing advice, angle change from the latest hold, initial baseline in session summaries and PDF, and exercise-level benchmark results. Optional observer references now support a static start-angle comparison.

## Session feedback 0.10.0

Added optional patient ratings, session-linked therapist messages and four recovery graphs. Weekly summaries show submitted ratings. The full clinical PDF includes therapist notes and shared messages.

## Weekly follow-up 0.9.0

Added reminders on My exercises, one-time calendar events, missing-record alerts on Motion Lab and weekly reports with print support. Earlier weeks retain the historical plan schedules.

## Exercise library 0.8.0

Added 21 movements with offline illustrations, camera angle definitions and secondary form checks. Added search and filters to the exercise library and each plan row. Selecting a different exercise clears the numeric targets.

## Home report delivery 0.7.1

Connected report submission and its confirmation check now retry up to twice after network failures, timeouts and gateway errors. The app stops on account, validation and conflict errors.

## Connected clinic 0.7.0

Added Android clinic connection, a shared Django and PostgreSQL service, automatic dashboard refresh, a home report inbox and plan updates. Offline records stay on their device.

Version 0.6.0 pauses on orientation changes, releases the camera on backgrounding, handles late streams and explains how to retry after permission or device failures.

Version 0.5.0 highlights sustained movement changes, supports therapist review limits and carries per-rep observations into recovered sessions and reports.

Android 0.4.0 adds six movements, nine offline video guides, a joint filter and plans with up to nine exercises. New installations ask for the clinic name and start without patient records.

Android 0.3.0 restores interrupted sessions paused, preserves completed reps and requires another framing check after reopening.

Android 0.2.0 adds 24-hour recovery for stopped sessions, sign-in from the summary and safe retries after a lost confirmation.

Added a standalone Android build, device-local first run, camera permission handling and system file and print dialogs.
- Verified upstream migrations, system check and Vite build. Recorded six repository revisions.
- Added local launcher, isolated synthetic clinic, scoped API, record history, reviews, audit and encrypted snapshot utility.
- Added local Pose Lite, three movement definitions, timed counting, camera controls, progress comparisons and PDF export.
- Updated browser dependencies and added deterministic, Django and Edge checks.
Redesigned clinic sign-in, navigation, dashboard, patient screens and exercise library. Added original animated diagrams, mobile camera controls, local session date filtering and per-rep timing comparisons.
Added the Motion Lab workspace, responsive roster, recorded rep timeline and local IBM Plex fonts. Configured task-specific Codex skills and recorded the design selection.
Added tracking exclusion reasons, torso-change estimates, approved-session comparisons and an offline replay evaluator. Updated history, progress and the PDF. Older records remain readable.

## Local patient portal
Therapists can invite patients and revoke access. Patients can set a password, view current exercises, save supervised sessions and review recent totals. Apply migration 0003 before starting this build.

## Weekly schedules
Therapists can select exercise days for each plan revision. Motion Lab and the patient portal show the next scheduled day.

## Multi-exercise plans
Therapists can assign up to six movement and side combinations in a single revision. Each exercise has its own targets, instructions and supervised session history.

## Attendance
Patients and therapists can check the last 14 days of scheduled exercises for current plans. Due exercises link back to the patient guide.

## Session trends
Therapists can switch between four measurements and select a session directly from the graph to update the personal baseline table.

## Live feedback
Both camera views show movement phases, hold countdowns, tracking recovery hints and alerts for configured speed and torso thresholds.

## Camera setup
The preview now highlights joints near the edge, reports visibility for each required joint and shows progress toward a stable view before Start and Resume.

## Competition benchmark
Added a therapist benchmark with 120 generated replay cases, an on-device empty-scene test, report export and printing. The offline CLI now accepts batches with separate performed and observable counts.

## Observer comparison
Added a separate webcam trial that hides the predicted count until a reference is entered. The local export includes per-trial errors, tracking coverage and inference timings.
