# Executed on Windows

## Persistent offline login and account switching 0.24.0

Backend and frontend suites pass. Android validation must confirm cookie persistence across force-stop and explicit account switching on a physical phone.

## Final rep and camera interruption 0.23.0

Run sessionCompletion.test.js and the synthetic browser workflow. The new test covers a confirmed final count followed by tracking loss, draft recovery, an incomplete count, observer trials and a screen already finalized. Physical camera accuracy remains unverified.

## Patient directory sorting 0.22.0

The production build and 326 frontend tests passed. Manual review of sorting on a large roster remains for the therapist device check.

## Therapist adherence trend 0.21.0

Weekly attendance tests cover the data used by the four-week trend. Browser and print review remain outstanding on a physical device.

## Daily routine and completion 0.20.0

Frontend unit tests cover motion, voice and attendance. The synthetic browser replay checks that the final accepted rep opens the results screen. Browser tests do not establish tracking accuracy with people or Android voice playback quality.


## Voice coaching and rest 0.19.0

Run node --test coach.test.js in frontend. The tests cover the 30 exercise definitions, rejected and accepted reps, set boundaries, rest timing, speech cancellation and missing local voices. The browser replay in smoke.mjs uses a synthetic knee movement and a speech stub. It checks a rejected rep, spoken count, frozen active time, countdown and return to tracking. These tests inspect speech requests. They cannot verify sound quality, device latency or tracking accuracy on people.

## Starting position and direction 0.18.0

Run node --test startProfile.test.js from frontend. Tests cover stable references and reset cases for all 30 exercises, both sides and two layouts. Direction tests cover 13 movements on both sides with expected and reversed movement. The seated march reversal also fails the prescribed joint range. Browser checks use generated landmarks. They do not measure accuracy on people.

## Simultaneous posture checks 0.17.0

Run node --test movementMonitor.test.js from frontend. The matrix covers 30 exercises, both sides, two orientations and seven scenarios. All 120 steady cycles counted once. All 360 first, second or simultaneous deviations were excluded once. Another 360 cases injected a missing second measurement, stationary movement signal or missing return into the tracker. None counted. A separate knee test at 15 and 30 fps varied the actual landmarks so thigh movement alone reached the angle target. Only the valid cycles on either side of that attempt counted. These tests do not measure performance on people.

## Posture checks 0.16.0

Run node --test formCheck.test.js from frontend. The combined landmark test covers 30 exercises, two sides and two orientations. The primary joint reaches its target in every case. All 120 steady examples counted once. The counter excluded all 120 sustained deviations. Separate checks at 15 and 30 fps cover a brief spike, a configurable limit, torso change, loss of visibility through the final frame and the next valid rep. The generated frames test the software rules only. They cannot establish sensitivity or specificity on people.

## Slow movement tracking 0.15.0

Run node --test smoothing.test.js in frontend. The 2,520 v4 replays cover all 30 exercises on both sides, portrait and landscape, at 15, 25 and 30 fps. The counter counted each of 1,080 complete reps once. It counted none of the 1,440 short holds, short movements, stationary cases or interrupted holds. A separate irregular timing check counted two successive reps per exercise.

In the 360 noisy hold cases, a synthetic 4° spike every 0.4 s repeatedly interrupted the required one-second hold with v3. The v4 median recovered all 360. A separate stationary point alternating by ±0.004 of the image width at 25 fps had 59.5% less RMS displacement on the canvas over 100 frames. These are controlled signal tests. Neither result measures phone camera accuracy.

## Camera guidance 0.14.0

Run node --test cameraGuide.test.js from frontend. All 120 synthetic recovery sequences passed across 30 exercises, two sides and two orientations. Each sequence included a full rep, a rep interrupted by 19 absent frames at 25 fps, then another full rep. The counter kept both completed reps and recorded one partial. The separate framing test checked the 300 ms delay, edge direction, scale changes and completion priority.

## Tracking continuity 0.13.0

Run node --test continuity.test.js in frontend. The 1,080 synthetic replays cover 30 exercises, both sides and two video orientations. In 240 complete movements with one low-confidence joint at frame 38 or 83, version 0.12.0 counted 0 correctly and 0.13.0 counted all 240 once. Another 840 cases produced zero counts as expected. These tests use generated landmarks and cannot establish camera accuracy.

## First session and camera setup 0.12.0

The browser smoke test checks first-run guide persistence and exercises the placement example and tracking loss with simulated frames. Retest on the phone used in the guide review to establish whether the changes improve real tracking.

## Camera calibration 0.11.0

Run node --test *.test.js in frontend for 93 tests. The new checks include 120 calibration setups across 30 exercises, both sides and two orientations, plus 360 independent motion cases. The Django suite has 18 tests covering baseline bounds and persistence. Use docs/EVALUATION.md to reproduce the packaged model check. Run node smoke.mjs after a web build to test interrupted calibration and blind trial comparison using generated data.

## Session feedback 0.10.0

Run node --test *.test.js in frontend for 87 tests. Run node sync.mjs after rebuilding to check zero pain, difficulty, report retry, private and shared notes and three plotted sessions. The 18 Django tests passed with SQLite and PostgreSQL, including range checks, private notes and a new message about an older session.

## Weekly follow-up 0.9.0

Run node --test *.test.js in frontend for 84 checks. weekly.test.js covers revisions, multiple saves, zero reps, flexible schedules, local week boundaries and reminder timing. After building, node sync.mjs seeds missed days, follows the alert, renders the weekly PDF, checks the generic calendar event and verifies delivery after retry. Test calendar insertion, alert delivery and system printing on physical Android separately.

## Exercise library 0.8.0

Run node --test *.test.js in frontend for 80 checks, including 1,200 simulated cases and isolated form signals on both sides. Run node smoke.mjs after building for all 30 videos, combined filters, no matches, mobile layout and plan revision. Django tests include plan creation for every exercise. Run python scripts/check_catalog.py after packaging both builds. Synthetic tests do not measure human pose accuracy.

## Home report delivery 0.7.1

Run node --test *.test.js from frontend (59 passed). After a web build, node sync.mjs drops the initial request and the next response after commit. It checks identical request bodies, a single history record and one therapist inbox item.

## Connected clinic 0.7.0

Run node sync.mjs from frontend after rebuilding the web app. Two independent browser contexts passed invitation activation, report delivery, retry without duplication, PDF retrieval, target revision, stale submission rejection, pause and revocation. All 56 frontend tests and all 17 Django tests passed (Django on both SQLite and PostgreSQL 16). A temporary PostgreSQL clinic passed migration, shared cache, login and secure cookie checks. After a fresh frontend build, run python scripts/package_clinic.py from the project root. The extracted archive passed collectstatic, WSGI initialization, command discovery and Django checks using local dependencies.

Run node --test cameraAccess.test.js in frontend for permission and device errors. The browser workflow simulates denial, a delayed stream after backgrounding, muted video, orientation change and a disconnected track. It checks stream release and reauthorization of the view before Resume. Test native permission dialogs, lock screen, rotation and front/rear switching on Android separately.

Run node --test formCheck.test.js from frontend. Synthetic cases cover both sides, sustained and transient changes, missing landmarks, sudden segment jumps and individual thresholds. The browser replay shifts the thigh independently of torso lean, restores a draft and checks therapist review. Before clinical use, compare flagged, missed, false and unassessed reps against independent observations for each movement.

Version 0.4.0 includes nine movements, two sides, two aspect ratios and ten scenarios per combination. The 360 generated trajectories check angle logic, not clinical accuracy. Browser checks cover filters, mobile selection and all nine videos. Run .venv/Scripts/python.exe scripts/test_android_setup.py for isolated first-run checks.

The recovery regression reloads after the first confirmed rep, checks that Resume requires fresh framing and confirmation, then replays the second movement with its distinct torso change. A separate motion test interrupts an unfinished movement and checks the next full rep. Django tests reject stale checkpoints and final saves.

Recovery regression in frontend/smoke.mjs reloads a stopped two-rep session, expires the login, restores access and drops the first successful save response before retrying. Django tests check account isolation, draft discard, altered retries and a single stored record. Run scripts/start.ps1 to migrate an existing Windows preview before opening the updated UI.

## Android 0.1.0

API 37 x86_64 emulator, airplane mode, Wi-Fi and cameras off. Signed release passed APK v2/v3 verification, cold startup, first-run password setup, install -r of the same APK and therapist sign-in with the original account. Sample Patient and the assigned plan loaded. A deliberately isolated debug run also exercised patient activation, assignment access, PDF generation and 30 blank frames with zero false detections. This measures empty-scene behavior only.

Repeat with a new version before shipping an upgrade. Physical ARM64, live movement accuracy, camera lifecycle and native save and print dialogs remain open.
- Upstream Django check and migrations, React production build passed using Python 3.12 with web runtime dependencies. Original user flows were not fully exercised.
- Final backend from backend directory with SECRET_KEY set: ../.venv/Scripts/python manage.py test physioapp passed 5 tests. Includes authentication, CSRF, admin, access boundaries, archive, consent, plan revision, duplicate prevention, review, PDF and throttle threshold. Migration drift check clean.
- From frontend run node --test motion.test.js. 13 tests passed. Synthetic angles, both directions, side mapping, confidence, gaps, pauses, speed, noise and holds. npm run build passed. npm audit reported zero known issues on the final dependency tree.
- From frontend run node smoke.mjs with Edge installed and port 8127 free. Isolated SQLite test database. Edge native fake media timed out. Using an in-memory canvas, real local WASM and model loaded and start stayed disabled without a body. Login, registration, baseline, plan, synthetic motion engine events submitted via API, progress and PDF download passed. This bypasses positive camera tracking and live control clicks.
- Demo snapshot restored to an empty test directory. SQLite integrity ok, one synthetic plan, no sessions in django_session.
- Physical webcam, positive live rep accuracy, latency benchmarks and independent clinical review outstanding. See TASKS.md.
Responsive pass in Edge with 320, 390, 768, 1024 and 1440 CSS pixel viewports. Login, dashboard, library, registration, plans, setup and progress had no horizontal document overflow. Verified mobile menu, pause and play, reduced motion, second-rep selection, model loading with no visible body and PDF download. Inspected screenshots. Motion suite 13/13. Physical device and live positive tracking checks remain pending.
Motion Lab passed the Edge smoke test across five widths. The populated workspace test checks a hidden patient selection, a visible Start action at 390 × 844, degree symbols, the second rep, a plan change and export. The detector returned no source findings for Lab.jsx. Manual screenshot review identified five fixes. The test uses synthetic records and an in-memory stream.
Version 2 supersedes the earlier test counts. From frontend run node --test motion.test.js quality.test.js (25 passed), node evaluate.mjs (8 synthetic scenarios), and node smoke.mjs. Django tests passed 5/5. Edge ran real WASM on a blank canvas, then a separate test-only landmark replay through Start, Pause, Resume, Stop and Save. Approval, personal comparison, plan revision, mobile layout and PDF download passed. Replay is isolated to the test browser. No positive real-camera evaluation yet.

Patient portal checks passed with 10 Django tests and 25 JavaScript tests across the app. Edge exercised invitation, activation, responsive layouts, sign-in, synthetic movement replay, saving, therapist review and revocation. Replay tests the interface and persistence. Physical camera accuracy remains unverified.

Weekly schedule tests cover invalid and duplicate days, plan revision history, patient visibility, flexible plans and local dates across a year boundary. Run node --test schedule.test.js motion.test.js quality.test.js in frontend. The Edge smoke test selects Monday and Thursday and checks the patient view at five widths.

Multi-exercise coverage checks invalid second targets, cross-patient references, stale revisions, removal and patient visibility. The Edge workflow adds an elbow movement to a knee plan, reopens the revision and verifies the selected patient exercise at five viewport widths.

Run node --test attendance.test.js schedule.test.js motion.test.js quality.test.js in frontend. Attendance tests cover 14 local dates, schedules, pre-assignment dates, retries, zero reps, patient isolation and the history cap. The Edge workflow checks the therapist and patient views and selecting a due movement.

The quality suite checks graph ordering, model and revision isolation, review labels, missing values and measured zero. Edge switches metrics, selects older and newer sessions, checks table highlighting and verifies layout at five viewport widths.

Run node --test liveCue.test.js motion.test.js attendance.test.js schedule.test.js quality.test.js from frontend. Live cue tests cover elbow direction, holds, interruption, completion and threshold priority. The Edge smoke test hides and restores a synthetic pose, checks pause and resumes to target count. Test real camera stalls separately.

Run node --test setupCheck.test.js liveCue.test.js motion.test.js attendance.test.js schedule.test.js quality.test.js in frontend. Camera checks cover missing joints, frame margins, crowded scenes, gradual drift and timestamp gaps. Edge uses a blank stream followed by synthetic poses to test edge warnings, therapist confirmation, live tracking and resume.

Run node --test benchmark.test.js setupCheck.test.js liveCue.test.js motion.test.js attendance.test.js schedule.test.js quality.test.js in frontend. The benchmark tests verify the matrix, label weighting and malformed input handling. Edge runs the real empty-scene model before any test-only pose interception. The smoke workflow filters results, checks the JSON export and generates an A4 report.

Run node --test trialStats.test.js benchmark.test.js setupCheck.test.js liveCue.test.js motion.test.js attendance.test.js schedule.test.js quality.test.js from frontend. The smoke test uses two simulated reps and a deliberately different reference of three. With the demo running, node webcam-check.mjs opens the default camera for a six-second diagnostic. Run only with permission from everyone in view. It prints aggregate measurements and closes the stream.
