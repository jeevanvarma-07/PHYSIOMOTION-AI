|Feature|Reference|Rights|Integration|Contribution|Verification|

## Persistent offline login and account switching 0.24.0

Session cookie age and browser-close behavior are configured in backend settings. MainActivity enables and flushes Android WebView cookies. Existing logout endpoints provide the account switch boundary.

## Final rep and camera interruption 0.23.0

sessionCompletion.js checks only the existing accepted event count and assigned plan. Camera.jsx uses this check on camera failure and in the queued completion callback. No new patient data or external model was added.

## Patient directory sorting 0.22.0

Lab.jsx sorts the existing patient records in memory. No new patient data or external service is used.

## Therapist adherence trend 0.21.0

Weekly.jsx derives four bars from the existing weekly attendance function. No external data, inference or new patient metric is introduced.

## Daily routine and completion 0.20.0

Camera.jsx uses accepted motion events to open the existing results screen. Portal.jsx uses scheduled attendance records and existing assignments to show today’s routine. Recovery.jsx graphs saved session values. No new data source, external voice service or clinical score was added.


## Voice coaching and rest 0.19.0

Project code in coach.js and Camera.jsx uses the existing exercise text, live cues and accepted events. CoachSpeech.java selects an installed English Android voice. The WebView checks the requesting URL and current page against the active origin. Browsers use voices marked local by the speech API. No speech recordings, model weights or third-party sound files were added. Automated tests use synthetic input and mock output.

## Starting position and direction 0.18.0

Project code in startProfile.js derives posture and signed motion from the existing on-device pose landmarks. It requires four or more stable samples spanning at least 350 ms alongside the primary calibration. The signed direction check uses the preview selection or both hip landmarks and compares the projected segment with its starting orientation. The profile stays in memory. The server preserves the v7 label while validating the same session fields as v6.

## Simultaneous posture checks 0.17.0

Project code pairs the existing MediaPipe posture check with a second angular or frame-relative measurement. The two monitors maintain separate starting references and time windows. MovementMonitor checks the intended segment at the target and on return before committing a rep. The server validates both reported measurements and exclusion totals. Raw video and landmark paths remain local.

## Posture checks 0.16.0

The project uses the existing MediaPipe landmarks and six types of projected posture checks. Motion holds a completed cycle until FormMonitor verifies the final observation. The client sends accepted events and aggregate exclusion totals. The clinic checks v5 event measurements against the plan and rejects missing measurements or inconsistent totals. No new model or patient images were added.

## Slow movement tracking 0.15.0

Project code adapts canvas smoothing to displacement and elapsed time. It drops hidden points and resets history across missing poses. The independent v4 counter filters accepted angles with a three-sample median when the samples span at most 150 ms and 8°. This can delay a slow change by one frame. The existing exponential filter follows the median. Settled measurements converge to the repeated value, with a 1e-9 degree tolerance for floating-point boundary comparisons.

## Camera guidance 0.14.0

CameraGuide uses the assigned view, existing MediaPipe landmarks and the calibrated limb scale. Project code selects the closest picture edge and waits 300 ms before warning about a visible joint near it. Outside joints trigger an immediate cue. Guidance leaves the v3 counter and model unchanged.

## Tracking continuity 0.13.0

The project adds a deterministic recovery rule after MediaPipe Pose Lite inference. It requires a single low-confidence joint between consistent measurements within 120 ms, away from the start and target. The two visible joints must remain close to their previous locations. The application records the excluded frame and keeps the elapsed interval inside the rep. Model weights and visibility thresholds stay unchanged.

## First session and camera setup 0.12.0

Phone placement uses the existing project-authored exercise illustrations. The on-device MediaPipe Pose Landmarker Lite model estimates joint locations. Application code uses visible landmarks to estimate image-plane angles and count repetitions against the assigned boundaries.

## Camera calibration 0.11.0

Calibration uses median image-plane angle and relative landmark geometry. View suggestions are unvalidated heuristics. Independent test vectors in exerciseValidation.js are engineering data. The guide diagnostic reuses project-authored animations, drawing coordinates from scripts/render_guides.py and the packaged Pose Lite detector. No patient records or recordings were used.

## Session feedback 0.10.0

Recovery.jsx and recoveryData.js use local SVG rendering and recorded session data. The 0–10 pain rating and 1–5 difficulty question are self-reports. The projected angle graph averages each completed repetition’s maximum minus minimum. It is sensitive to camera view and exercise targets.

## Weekly follow-up 0.9.0

Project code in weekly.js and Weekly.jsx derives all summaries from already authorized state. Android opens a calendar editor or print dialog after a user gesture. Browser calendar files contain generic text and event times. No notification service or extra calendar permissions were added.

## Exercise library 0.8.0

The 21 new MP4 and WebP pairs are original illustrations generated by scripts/render_guides.py. Templates use the existing MediaPipe landmarks and shared form rules. Each rule measures a secondary segment or angle. The catalog includes variations by position and support. The camera cannot establish whether a support is present, identify a diagnosis or distinguish every variation.

## Home report delivery 0.7.1

The project’s frontend/src/delivery.js wraps the existing token-based session endpoint. The Playwright test simulates failures on each side of a successful database write.

## Connected clinic 0.7.0

Project code in ClinicActivity, ClinicOrigin, connected_settings.py, clinic.jsx and sync.mjs extends the existing portal. The deployment uses PostgreSQL, psycopg, Gunicorn and Caddy. The archive reuses the existing model and exercise guides.

The camera recovery messages, MediaStream cleanup, Android lifecycle handling and fake-stream regressions were developed in this workspace.

PhysioMotion implements its own 2D segment and joint change checks using MediaPipe landmarks. The exercise illustrations and [NHS lower limb exercise reference](https://www.worcsacute.nhs.uk/leaflets/lower-limb-strengthening-exercises/) provide movement context. The engineering thresholds are project choices without clinical validation.

The nine MP4 guides and posters are original drawings generated by scripts/render_guides.py. No external video or patient footage is included. Movement references include [NHS strength exercises](https://www.nhs.uk/live-well/exercise/strength-exercises/), [North Tees standing exercises](https://www.nth.nhs.uk/resources/standing-exercises/) and [Worcestershire upper limb exercises](https://www.worcsacute.nhs.uk/documents/documents/patient-information-leaflets-a-z/upper-limb-exercise/?layout=file). These sources do not validate the app.

The queued progress writes, recovery checks and synthetic split replay extend the local session draft implementation.

SessionDraft, same-account reauthentication, retry handling and the synthetic interruption regression were developed in this project.

The Android shell, local bootstrap and build scripts are project code. They package the existing PhysioBuddy application with Chaquopy and Android WebView.
|---|---|---|---|---|---|
|Identity and clinic|PhysioBuddy models.py, admin.py, migrations|MIT|Adapt|Scoped access, archive and consent|Django tests|
|Build|PhysioBuddy frontend Vite|MIT|Adapt|New entry, local fonts and assets|Build and Edge|
|Exercise measurement|Google Tasks Vision|Apache-2.0 runtime, model separate|Package|Local gating, geometry, timed FSM|Synthetic and negative video|
|Record history, analysis and reports|Original|Project|New|Entry links, charts, PDF|Django and Edge|
|Other five projects|See comparison|No imports|Conceptual review|Independent implementation|Static only|
|Movement illustrations and time comparison|Original React and SVG|Project|New|Articulated demonstrations and stored phase timings|Edge responsive test|

Weekly scheduling is a local extension. The Django plan form checks weekday numbers. Schedule.jsx and scheduleDate.js display the saved days and calculate the next date without external services.

Multi-exercise plan editing and revision checks extend the local Django Entry model and React clinic form. Existing single-exercise plans remain editable.

The local attendance.js calculation reads assigned weekdays, version creation times and server save times. Both portals use Attendance.jsx. All calculation runs on the local installation.

Trends.jsx renders an interactive SVG bar chart using the local baseline.js median and eligibility rules. The graph uses saved session events and requires no external chart service.

The local liveCue.js module reads the existing Motion state and TrackingGate reason. It adds no inference model, recording or network calls.

Local setupCheck.js uses the existing pose landmarks and tracking rejection reason. CameraSetup.jsx renders per-joint states and stability. The guide uses the existing camera canvas. No additional model, storage or service is involved.

The benchmark extends the local evaluate.mjs harness. Browser and CLI share src/evaluation.js. The empty-scene test uses the existing MediaPipe pose model on generated canvas inputs. No external dataset or patient record is used.

Trial.jsx uses the existing camera component and motion counter. trialStats.js compares counts and computes frame coverage. webcam-check.mjs is a local Playwright diagnostic that runs the installed pose model against a real video device and prints aggregate results only.
