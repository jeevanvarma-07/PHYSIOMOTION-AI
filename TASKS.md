# Priority queue

## Persistent offline login and account switching 0.24.0

On Android, close and reopen the app after therapist and patient sign-in. Confirm the session returns to the correct account, then use Switch account / sign out and sign in as the other existing account.

## Final rep and camera interruption 0.23.0

On a phone, verify that a disconnect immediately after the last accepted rep still reaches results. Compare the displayed count and saved report with an observer. Tracking accuracy still requires independent physical testing.

## Patient directory sorting 0.22.0

Review directory ordering with a larger synthetic roster and check keyboard selection on the therapist phone layout.

## Therapist adherence trend 0.21.0

Review the four-week adherence view with a therapist and confirm the labels remain readable in print and on a phone.

## Daily routine and completion 0.20.0

Check automatic completion, results feedback, and next exercise selection with a patient on Android. Review voice playback in the connected clinic and confirm the next assignment is appropriate when the therapist changes the plan during a session. Verify graph labels with screen readers.


## Voice coaching and rest 0.19.0

On Android, check the installed English voice in airplane mode and test a phone without an offline voice. Verify volume, timing, interruptions, rapid changes in posture and camera loss. Repeat in connected clinic mode. Check whether listeners can distinguish rep counts from the final three seconds of rest. Use synthetic records and keep live testing supervised.

## Starting position and direction 0.18.0

Test the setup on Android with a consenting volunteer and an independent observer. Include mirrored previews, seated and upright variations, limited mobility and camera occlusion. Compare mistaken exclusions and missed direction errors separately. The geometric cutoffs need therapist review.

## Simultaneous posture checks 0.17.0

Compare v6 exclusions with independent therapist observations on a phone. Include permitted torso movement during hinges, short excursions, assisted movements, camera shifts and side views with occlusion. Review both missed compensations and unnecessary exclusions before using these settings in care.

## Posture checks 0.16.0

Have the guide review the check and tolerance for each exercise. Compare counts with independent observations of correct and incorrect attempts on a phone. Record false exclusions separately from missed posture changes and camera losses. Check small foot segments and side views for frequent visibility failures.

## Slow movement tracking 0.15.0

During the supervised phone test, compare slow and regular reps with an independent observer. Check the delay before the start and target cues at low frame rates, especially for short holds. Record missed and extra counts separately. Synthetic jitter results do not predict phone accuracy.

## Camera guidance 0.14.0

Check the live guide on the target Android phone with a consenting volunteer and observer. Record the time from returning to view until Ready, count disagreements, inference latency and framing warnings during normal movement. Verify both front and side views.

## Tracking continuity 0.13.0

Repeat the guide’s phone test with consent. Compare app counts with independent observations for each exercise and side. Record missed and extra reps separately, along with device, lighting, frame rate and tracking interruptions. Check the amber overlay and joint cue during loss of visibility.

## First session and camera setup 0.12.0

Reproduce the guide’s tracking issue using the same phone, camera, movement and side. Note the camera error, tracking interruption or visible joints during the failed attempt. Run the existing observer comparison with consent before measuring real-world count accuracy.

## Camera calibration 0.11.0

Run the observer protocol on physical devices after the user is ready. Prioritize supported straight leg lift because of a large error on one illustrated frame. Check left and right, angle reference alignment, framing prompts and interrupted calibration for each exercise. Human accuracy, form detection and dynamic angle validity remain unverified.

## Session feedback 0.10.0

On two physical devices, check the ratings with the keyboard open, message refresh, optional fields left blank, graph values and full PDF handling. Use fictional records.

## Weekly follow-up 0.9.0

On a physical phone check calendar availability, cancellation, saving an alert and printing weekly reports in both clinic modes. Verify behavior when the therapist and patient use different time zones. Calendar events require manual changes after plan edits.

## Connected clinic 0.7.0

Verify the Compose stack on an approved HTTPS test host. Use separate devices to check activation, connection loss, retry, plan changes, logout and access revocation. Keep using fictional records.

On Android 0.6.0, verify the first camera prompt, deny and retry, background and lock, lens change, muted track and rotation. Confirm the camera indicator clears and no unfinished rep is counted.

Evaluate the version 0.5.0 form checks against independent annotations, including wrong starting positions, camera shift and auxiliary landmark occlusion. Keep observer labels independent of the live cue.

Verify Android 0.4.0 playback, clean setup and upgrades. Review the nine illustrations with a physiotherapist before any real patient use.

Check Android 0.3.0 upgrade and force-stop recovery with synthetic data. Compare the last confirmed rep count with the recovered count before resuming.

Verify device camera lifecycle, native exports, interrupted sessions and measured accuracy. See [Android handoff](ANTIGRAVITY_HANDOFF.md).
- Verify all 30 movements and both sides with a physical webcam, including occlusion, abrupt disconnect, permission denial and re-entry. Compare to independent annotations.
- Address main-thread latency and long sessions. Add session reauthentication without losing unsaved results, user inactivity locking and unsaved-change prompts.
- Add template administration, schedule exceptions, adherence trends and configurable sorting.
- Compare synthetic replay results with physical camera sessions. Expand source audit, licensing and security review. Validate non-Latin PDF fonts and accessibility.
Verify mobile fixed session controls with real camera input, landscape orientation, virtual keyboards and screen readers.
Check timeline readability with long recordings and repeat patient selection tests with a large synthetic roster.
Prioritize independent annotation and physical webcam tests of v2, including error versus tracking availability. Test tilted cameras and true multi-person cases. Continue supervised-only use with synthetic records.
