# Engineering preview

## Persistent offline login and account switching 0.24.0

The Android WebView keeps the authenticated cookie across normal restarts. Sign out explicitly clears the current session. The local clinic continues to keep records on the device.

## Final rep and camera interruption 0.23.0

A camera failure after the final accepted rep now completes the session. The completion check remains valid after draft recovery. The observer trial remains separate.

## Patient directory sorting 0.22.0

The therapist patient directory supports local sorting by name, creation date and body area. Sorting does not change patient records or server state.

## Therapist adherence trend 0.21.0

The weekly therapist report now shows four weeks of scheduled exercise adherence using existing attendance records. It does not create a clinical score or fill missing weeks.

## Daily routine and completion 0.20.0

The final accepted rep opens the results screen automatically. The patient can record pain, difficulty and a comment before saving. The portal lists today’s scheduled exercises and selects the next due assignment after a successful save. Spoken transitions follow the session voice choice. The recovery graph shows how many sessions have a value for the selected measure.


## Voice coaching and rest 0.19.0

All 30 exercises share an optional English voice coach. The session counts accepted reps within each set and gives spoken feedback on framing, form, holds and returns. Multi-set sessions offer timed rests from 15 to 180 seconds. Both settings start off. A pause freezes the timer. Reloading restores saved reps but clears audio and rest settings. Observer trials stay silent.

## Starting position and direction 0.18.0

New 2D v7 sessions check the starting view and compare subsequent starts with two calibrated references. Nine side-view exercises use a preview direction selected by the user. Four front-view exercises use hip landmarks. The camera estimates selected mismatches and cannot identify arbitrary exercises. See ANTIGRAVITY_HANDOFF.md for the list.

## Simultaneous posture checks 0.17.0

New sessions use 2D v6. Accepted reps carry formChange and extraChange. A shared angular limit applies to both checks except for seven exercises that use horizontal displacement as the second signal. See ANTIGRAVITY_HANDOFF.md for the mapping and thresholds. Older drafts retain their original counting rules.

## Posture checks 0.16.0

The 2D v5 counter uses one exercise-specific posture measure and an optional torso limit. A sustained change above the assigned form limit excludes the attempt. The default is 15 degrees for 0.25 seconds. A missing or unstable reference also prevents credit. The previous movement-cycle benchmark remains separate from posture tests. Earlier drafts retain their counting method.

## Slow movement tracking 0.15.0

The overlay and counter use separate filters. The tracking gate, camera setup and form checks still use the original landmarks. New reports carry the 2D v4 label so comparisons stay within the same method. The pose model is unchanged.

## Camera guidance 0.14.0

The live guide identifies the affected joint and the edge of the picture. It checks camera distance against the starting view. Repeated metric updates run at most ten times per second while the skeleton and counter still process fresh frames. Changes in tracking status and rep count appear immediately.

## Tracking continuity 0.13.0

New sessions use the 2D v3 counter across all 30 exercises. The camera shows visible limbs while the counter waits for a clear measurement. Amber marks the visible parts of the selected joint chain during a tracking interruption. The phone trial with an observer remains open.

## First session and camera setup 0.12.0

First-time sign-in and patient screens include a guide. Exercise setup shows the assigned phone view and side. Preview rendering avoids resizing the canvas on every frame.

## Camera calibration 0.11.0

Calibration uses a short stable hold for each session and resume. The initial baseline is retained for history and exports. The 30-exercise synthetic checks passed. The detector accepted only 50 of 720 guide illustration frames. Human accuracy remains unmeasured.

## Session feedback 0.10.0

Patient summaries accept optional pain and difficulty ratings. Therapists can leave a private review and an optional message. The patient portal lists the latest 30 shared messages independently of recent history. Both roles can compare sessions by movement and side.

## Weekly follow-up 0.9.0

Patients see scheduled work and can add a private one-time calendar reminder. Motion Lab groups missing records by patient. Reports now includes a printable weekly breakdown with previous-week comparison, estimated angles and tracking gaps.

## Exercise library 0.8.0

Android and the shared clinic include 30 guided movements across five areas. A therapist chooses up to nine per patient plan. The body area filter uses the patient profile. The therapist selects the functional problem and position. Exercise choices require clinical review.

## Home report delivery 0.7.1

Connected patients can recover automatically from brief interruptions during report delivery. Keep the summary open until delivery is confirmed. Closing the app stops retries.

## Connected clinic 0.7.0

The signed Android app can open a shared HTTPS clinic or run locally. The server archive passed local startup checks. No public host is configured. Docker, Caddy and physical phones still need testing with fictional records.

Android 0.6.0 adds explicit camera reconnection, platform-specific permission guidance and progress capture on interruptions. Native lifecycle behavior still needs a device check.

Android 0.5.0 adds exercise-specific camera observations, per-rep review and PDF results for all nine movements. Real-world accuracy remains unknown.

Android 0.4.0 adds nine guided movements, local video playback and an empty clinic on first install. Existing installations keep their accounts and data. See [the handoff](ANTIGRAVITY_HANDOFF.md).

Android 0.3.0 saves completed reps and pauses. Reopening the active plan restores progress with the camera off. Android process death remains unverified.

Android 0.2.0 adds stopped-session recovery for patients and therapists. The synthetic browser workflow passed. Physical-device process death and upgrade checks remain open.

Android 0.1.0 embeds the clinic on one device. Follow [the handoff](ANTIGRAVITY_HANDOFF.md) for setup and open checks.
Local Django/React build on branch physiomotion. Initial supervised path and offline vision assets installed. Run scripts/start.ps1 -Demo. See TESTING for evidence.
Partial release. Up to six distinct movement and side combinations per plan, one active therapist session, superuser administration and a separate patient portal for supervised sessions. Plans accept optional weekly exercise days. No remote access, full template editor or validated clinical accuracy. Comparison is a focused source review. Hardware, final dependency rights and deployment review remain open.
The responsive therapist workspace now includes animated movement illustrations and interactive rep timings. See docs/PROJECT_PITCH.md for comparison and demonstration guidance. The built-in Django administration console remains unchanged.
Motion Lab is the current therapist home. It shows patient selection, plan-specific targets, camera setup and an elapsed-time chart for completed reps. Use .agents/README.md for project skill sources.
The v2 measurement path includes confidence and continuity checks, per-rep torso change, optional review thresholds, saved quality records and personal comparisons. The local demo runs the tested patient portal build with migration 0003.

Exercise attendance covers current scheduled revisions for 14 local days. Prior versions remain in history. No automatic missed-session alerts.

The therapist Progress tab plots session medians for excursion, time per rep, speed and torso change. The graph includes review status. Baselines use earlier approved sessions only.

Live cues use the therapist’s plan and current tracking estimates. Synthetic replay covers interruption and recovery. Physical camera tests remain open.

Camera setup includes a framing guide and an angle stability check. Side and camera orientation remain manual checks. The margin is advisory.

The competition demo includes reproducible synthetic replay and empty-scene inference. It does not establish accuracy on human movement. See docs/COMPETITION_DEMO.md for the walkthrough.

An Iriun webcam delivered live frames. One six-second check detected a single pose in all 149 processed frames. The right shoulder passed 148 frames and reached stability. The right elbow passed 97 without reaching stability. This is an unlabelled device check only. Observer-labelled rep count and independent angle accuracy remain open.
