# PhysioMotion Android 0.21.0

## Voice coaching and rest 0.19.0

In camera setup select Turn on voice to hear a preview. Use an installed English voice and check media volume. Choose Rest between sets for a multi-set exercise. Pause keeps the time left while the page stays open. Reopening the exercise clears the timer. Verify playback on a phone before relying on audio.

Open this PhysioBuddy folder in Antigravity. Read AGENTS.md, PROJECT_STATE.md and TESTING.md. Keep the approved Motion Lab design. Use synthetic records only.

## Home sessions

Follow deploy/README.md to host the clinic. The therapist signs in and issues an invitation. On Android choose Connect to a clinic and enter the same HTTPS address. Activate the account there. Save and send report puts a completed session in the therapist inbox. Keep both devices online.

## Install and sign in

Copy android/PhysioMotion.apk to a 64-bit Android phone (ARM64 or x86_64, Android 8 or newer) with a current Android System WebView. Open the APK with Files. If Android asks, grant that installer permission for this install and turn it off afterwards. Keep Play Protect enabled.

For offline use on a fresh install, enter a clinic name and choose separate passwords of at least 12 characters for therapist and admin. Sign in as therapist. The clinic starts empty. Register a fictional patient and issue an invitation from the patient profile. Sign out and activate the patient on the same installation using the issued username and code.

Upgrades preserve existing accounts and records. If your original usernames were demo.therapist and demo.admin, continue using those names and passwords. Do not uninstall to change account names.

## Exercise library

Choose from 30 exercises by name, body area, movement problem or position. The plan editor starts with the recorded region when it matches a joint. Select each exercise explicitly and set its own targets. Play guide starts an original silent five-second video. The selected exercise appears in the plan, patient portal and camera setup. Each plan accepts up to nine movements. The example animation illustrates direction only. Follow the therapist’s assigned side, range and timing. The tracker estimates a projected angle between three landmarks. It cannot distinguish every exercise using those landmarks, verify full-body form or confirm support use.

The frontend catalogue lives in frontend/src/motion.js. Keep backend/physioapp/exercises.py, angle directions, report names, offline clips and tests in sync. The MP4 and WebP assets are tracked. To regenerate them run scripts/render_guides.py with Pillow and imageio-ffmpeg 0.6.0 installed in a build environment.

In offline mode the phone has its own database. A desktop invitation cannot activate an account on the phone. A therapist on another device cannot see sessions saved here. Clearing app storage or uninstalling removes local records. Exported reports may remain in the selected folder.

## Checking the start in version 7

Show the assigned side and include the hip and knee in side views, even for upper-body exercises. The app compares the visible thigh with the seated or upright assignment. It also checks elbow posture for arm raises, upper arm position for elbow exercises and knee position for a straight leg lift. Front views cannot reliably establish whether a person is seated. The therapist still confirms the starting position and support.

The observed angle must be on the starting side of the assigned boundary. Both posture signals must settle before Start becomes available. The phone keeps their median references in memory, checks later starts against them and collects new references on Resume. The plan stays unchanged.

For armLift, bentReach, seatedReach, overhead, wallWalk, legLift, hipLift, march and backReach, select the direction the person faces in the preview. This is independent of the assigned body side. For shoulder, seatedSide, bentSide and hipSide, show both hips so the app can estimate outward motion. A reversed selection, a rotated camera or occluded joints can cause a missed or incorrect count.

## Posture checks and rep counts

For new sessions, the therapist can set a form limit per movement. A change above that limit in one direction for 0.25 seconds excludes the attempt. The fallback is 15 degrees. Both defaults are engineering settings awaiting validation. A separate optional torso limit applies to the peak measured change. Confirm that each check suits the movement before assigning it.

Versions 6 and 7 require both checks in view. The first check is listed below.

| First observation | Exercise IDs |
| --- | --- |
| Thigh orientation | knee, kneeCurl, sitHinge, toeRaise |
| Upper arm orientation | elbow, elbowExtension, curl, straighten, highExtension |
| Decrease in elbow angle | shoulder, armLift, seatedReach, seatedSide, backReach, overhead |
| Line between both hips | hipSide |
| Torso orientation | hipLift, heelSlide, march, legLift, bentReach, bentSide, wallWalk, heelRaise |
| Heel to toe orientation | squat, standUp, wallSlide, chairSquat, hinge, wallPress |

| Second observation | Exercise IDs |
| --- | --- |
| Torso orientation | knee, kneeCurl, hipSide, shoulder, armLift, seatedReach, seatedSide, backReach, overhead, elbow, elbowExtension, curl, straighten, highExtension |
| Thigh orientation | heelSlide |
| Horizontal ankle shift | squat, standUp, chairSquat, wallSlide |
| Horizontal hip shift | hipLift, march |
| Knee angle | hinge, legLift |
| Foot orientation | sitHinge |
| Elbow angle | bentReach, bentSide |
| Horizontal wrist shift | wallWalk |
| Shoulder, hip and ankle alignment | wallPress |
| Shin orientation | heelRaise, toeRaise |

Both angular checks share the form limit. Horizontal shifts use 5% of the shorter image dimension. During the target hold, the app checks hip rise for sit to stand, hip descent for squats and wall slides, and shoulder travel toward the wrist for wall presses. The minimum projected travel is 3% of initial shin or forearm length. Hinges check torso rotation. Other movements check the rotation of the segment beyond the primary joint. The rotation threshold is 35% of the assigned angular excursion. At the end the moving segment must recover at least 35% of its measured target displacement alongside the ordinary return to the start angle. These engineering heuristics need validation with people.

Look for the correction beside the count. Return to the starting position and wait for Ready. If the camera cannot verify the required view it excludes the attempt. Check the framing before continuing. Follow the assigned workload and ask the therapist about repeated exclusions. The session summary separates form changes, torso changes and unverified attempts.

The camera compares the observed position with the start of the rep. It can miss an incorrect starting posture, movement out of the picture plane, missing support or a different exercise. Foot tilt cannot establish heel contact. Moving the camera can cause false exclusions.

See frontend/src/formCheck.js and frontend/src/movementMonitor.js. Versions 6 and 7 save two sustained changes per accepted rep. The session totals count simultaneous violations once. Older drafts keep their previous rules and older reports may include flagged or unassessed reps.

## Camera interruptions

Allow camera starts capture. Android prefers the front camera when available. Switch devices during setup or while paused. If you leave the app or disconnect the camera, choose Reconnect camera when ready. Check the side and framing again, then select Resume. A screen rotation pauses the session for another view check. Stop session still opens the summary when the camera is unavailable.

If Android blocks access, open the app’s camera permission in Android Settings. The app only requests video. The simulated browser checks do not exercise the phone’s permission dialog or hardware.

## Recover an interrupted exercise

Each completed repetition and pause triggers a local recovery write. After an interruption, reopen the same exercise in the same account within 24 hours of the last successful write. The camera stays off. Choose Allow camera, repeat the setup check and confirm the view before resuming. Stop session opens the summary without requiring camera access. A movement that was underway must start again. An abrupt shutdown can lose everything since the last confirmed write.

## Recover a stopped session

Wait for the message confirming that measurements were kept. Within 24 hours, sign in on the same installation with the original account and open the same exercise using the camera setup or start session button. The summary opens before camera access. Review the measurements, add any comment and choose Save results or Discard results. A saved or discarded summary no longer appears.

Only the current authorized plan can reopen a draft. The app keeps one recovery copy per account and plan. Unfinished movements, observer trials, video and unsaved comments do not survive closing the app. If sign-in expires while the summary is open, sign back in there and save again. If a save confirmation is lost, retry without changing the comment.

## Rebuild on Windows

Use PowerShell 7. A fresh checkout needs uv, Node with npm, JDK 17, Android SDK platform 36 and build-tools 36.0.0. Use Gradle 8.14.3. The first build needs internet for dependencies. On this workstation reuse the existing environment.

```powershell
# Fresh checkout only
./scripts/setup.ps1
# Every Android release
./scripts/android.ps1
```

Run the script from the project root. It builds the frontend separately from the desktop preview, checks the model and signs the APK. Keep android/.signing private on the original Windows account. Its password file uses Windows account protection. Losing the key prevents in-place signed updates. Never put the key, passwords or databases in Git or an AI prompt. Increment versionCode in android/app/build.gradle before distributing an update.

## Where to work

- MainActivity.java owns WebView navigation, system insets, camera permissions and export dialogs.
- android/app/src/main/python starts Django, runs migrations and creates the first local accounts. Review android/app/build.gradle whenever a backend module or dependency changes. The package uses an explicit file list.
- backend/physioapp handles access rules, plans, sessions and reports. Keep patient and therapist authorization on the server.
- frontend/src/Camera.jsx connects local pose inference to movement logic. Keep uncertain frames out of rep counts. Use docs/EVALUATION.md for the later accuracy study.

## December 28 priorities

1. Test migration to a newer version with synthetic records. Same-version reinstall passed. Verify recovery after Android process death and an update from 0.5.0.
2. On a physical phone later, test camera refusal and retry, background and resume, rotation, native PDF and JSON saving, printing and offline restart. Record device, Android version, WebView version and failures.
3. After the app passes those checks, run the supervised observer protocol. Report errors, rejected frames and device performance separately. Empty scenes cannot establish movement accuracy.
4. Verify connected care on a staging host with two devices. Review licenses, privacy and clinical validation before wider distribution.
