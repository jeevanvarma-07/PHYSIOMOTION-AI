# PhysioMotion AI

## Exercise library 0.8.0

Therapists can search 30 exercises by name, area, functional problem and position. [See the patient and therapist walkthrough](docs/WORKFLOW.md).

## Connected clinic 0.7.0

For home sessions, [set up a connected clinic](deploy/README.md). Both devices must use the same clinic address. The offline phone clinic keeps separate accounts and records.

See [Android installation and rebuilds](ANTIGRAVITY_HANDOFF.md) for the standalone offline preview.
The exercise library includes nine offline video guides. New Android installations start with an empty clinic. The desktop instructions below use separate test accounts.

Local Windows engineering preview for synthetic data and clinician-supervised technical evaluation. No medical clearance. Based on PhysioBuddy (see LICENSE and docs/UPSTREAM_README.md).

## Start
Use PowerShell 7 in this directory. On a fresh checkout install uv and Node 22.17+, then run ./scripts/setup.ps1 once with internet access. This workspace already has the environment, model, WASM and build.

    ./scripts/start.ps1 -Demo

Open http://127.0.0.1:8000 and sign in as demo.therapist or demo.admin using the temporary password printed at launch. The password rotates each demo start. The separate demo database retains local edits. Stop with Ctrl+C.

Select Patients → Sample Patient → Plans → Start session. Allow camera, confirm orientation and side, then wait for the indicated joints to stabilize. Stop to review the summary and explicitly save. The participant stays under supervision on the same machine. Use History to review, Progress to compare sessions, Reports to download a PDF. Never enter real patient data.

## Try patient sign-in

1. As demo.therapist, open Patients → Sample Patient → Overview. Choose Invite patient and copy the username and single-use code.
2. Sign out. Select Activate patient account and enter the username, code and a new password within 15 minutes.
3. Choose a current exercise. If none appears, ask the therapist to assign an active plan with a start date of today or earlier. Keep the therapist present for camera sessions.
4. Stop and save the session. Sign out and return as the therapist to review History. To disable patient sign-in, choose Revoke access on Overview.

The account works on this installation. A phone at home cannot connect to the clinic computer through its localhost address.

## Empty installation
Start with ./scripts/start.ps1 -CreateAdmin once, then ./scripts/start.ps1 for subsequent starts. In Administration create a hospital with the administrator as owner, a separate active staff user without superuser or hospital-admin flags, and a Doctor Profile linking that user to the hospital. Fill qualification and speciality. Sign out and sign in as that therapist. Register a synthetic patient, record an assessment, grant test consent and create an active plan with start date today or earlier. Each plan contains one exercise. Multiple plans can be active.

Rebuild changes with npm run build in frontend, then restart the server. Use the single-origin launcher. Legacy pages, seed script, requirements.txt and old deployment instructions belong to upstream and are inactive. See TESTING.md and SECURITY.md.
For tracking evaluation, run node evaluate.mjs in frontend. See docs/EVALUATION.md. To view a personal baseline, approve a completed test session in History, save another on the same plan version and open Progress.

## Weekly exercise days
Under Patients → Plans, create or revise a plan. Select the weekdays for supervised exercise, then save. Leave every day clear for a flexible plan. The patient portal shows the next scheduled day using the device calendar. An extra session is still possible. The schedule does not track attendance.

## Assign several exercises
Open Patients → Plans → Create plan. Enter the shared dates, goals and schedule. Set the first movement’s targets, then choose Add exercise. Each movement and side combination can appear once. Save the plan after entering all targets. To change the whole plan, use Revise plan on exercise 1. To remove the first movement, replace its fields with the movement you want to keep and remove the duplicate row. The patient chooses one movement at a time under Assigned exercise.

## Check exercise attendance
Open Patients → Progress or scroll down in My exercises. Expand a date to see scheduled movements and the highest rep count from a single saved session that day. View exercise opens the guide for a movement due today. It leaves the camera off.

The last 14 local calendar days include today. Counting begins on the later of the assignment date and plan start. Only current active revisions with weekdays count. A saved attempt can have zero reps. No record means no session was saved here for that day. It cannot establish whether someone exercised elsewhere.

## Compare movement measurements
In Patients → Progress, set the date range and choose a session with completed reps. Select a trend measure. Each bar shows the median across completed reps for one session. Select a bar to compare that session with earlier approved sessions from the same plan revision and tracking setup. A longer bar means a larger value. Whether that matters depends on the exercise and its goals.

## Follow live cues
After the therapist confirms setup, start the session. Read the panel below the video for the rep phase, target, hold time and count. If tracking drops, the camera message replaces the movement cue. A lost rep must start again. Pause hides the panel. At the target count, choose Stop session to review and save.

## Check camera framing
After Allow camera, check the three named joints under the preview. The dashed line marks a 5% margin. An amber ring means a tracked joint is near the edge. Leave room for the movement and wait for Tracking stable. The therapist still confirms the side and viewing direction. This check does not calibrate the lens or verify measurement accuracy.

## Competition demo
Sign in as a therapist and open Benchmark. Choose Instant jump to show a false count, then Hidden joint to show the visibility tradeoff. Run model test for device timings. See [three-minute demo](docs/COMPETITION_DEMO.md) and [evaluation protocol](docs/EVALUATION.md).

## Webcam trial
Open Benchmark → Webcam trial as the therapist. Use one consenting volunteer. Keep the supervising observer outside the image. Set the movement, side and agreed boundaries. Confirm the framing, wait for stable tracking and press Start. Count only during active trial time. Stop, enter the observer count and reveal the comparison. Download results before leaving Benchmark. This technical test does not create a patient session.
