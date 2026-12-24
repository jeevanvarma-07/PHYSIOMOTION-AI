# Exercise plans at the clinic and at home

Use fictional patient records for technical testing. The app still needs clinical review and testing on physical devices.

## Before the first home session

The clinic operator follows the [server setup guide](../deploy/README.md). The therapist and patient use the same trusted HTTPS address. An offline clinic on a phone has separate accounts and records.

1. The therapist signs in, registers the patient, records consent and completes the assessment. Enter the affected area and condition in the patient profile.
2. Open Patients, select the person and choose Plans, then Create plan. Set a schedule and start and review dates. The exercise list uses the recorded joint when it recognizes one.
3. Filter by movement problem and position or search by name. For example, Hip, Lifting the leg and Seated find Seated march. Filters organize choices. The clinician decides suitability, restrictions and targets.
4. Choose the side, start and target angles, sets and reps. Use Add exercise for another movement. Each of up to nine movements has its own targets and shares the plan schedule. Set status to Active and save. Open a different profile to assign a different plan.
5. Choose Invite patient. Share the clinic address, username and 15-minute activation code privately. On Android the patient selects Connect to a clinic and Activate patient account, then creates a password.

## On scheduled days

The patient signs in at home, opens My exercises, checks instructions and plays the guide. Follow the assigned camera view and side. Complete camera setup, perform the assigned session and review the summary. Select Save and send report. Keep the summary open until confirmation. Connected sessions require internet. Video processing runs on the device.

## After a session

The therapist opens Home reports awaiting review from a phone or computer. Review measurements, tracking gaps and flags in the session history. Record the review or open Reports for a PDF. Review flags need interpretation. They cannot confirm a clinical error.

Use Revise plan between sessions to adjust the next assignment. Connected screens check for changes about every ten seconds while visible. There is no push notification. A revised or paused plan can close an open exercise.

## Reminders and missed records

On My exercises, select an outstanding movement to see its instructions. Open Set a calendar reminder and choose a time. The app offers the next scheduled day with an unsaved exercise at that time. On Android, confirm the date and notification in the calendar editor. In a browser, import the downloaded .ics event. The calendar controls delivery. Each reminder covers one date. Update it manually if the plan changes.

Motion Lab shows alerts for active plan revisions with a scheduled day before today and no saved session in the 14-day window. Select a patient to open the week containing the most recent gap. Check with the patient before interpreting an alert. Sessions are grouped by the date they were saved in the viewing device’s local time. A delayed upload or a time zone difference may affect the day shown.

## Weekly review

Open Patients, select the patient and choose Reports. Weeks run Monday through Sunday. Earlier week and Later week change the date range. Print / PDF opens the print dialog for this patient and week only. Download PDF below it still provides the full rehabilitation report.

The percentage divides scheduled exercises with a saved attempt by those with a save or a missing past record. Today’s outstanding work and future exercises do not lower it. A zero-rep save counts as a record below goal. Repeats count once toward attendance, using the highest single rep count that day. All saved attempts includes repeats, earlier versions and flexible exercises. The replacement version owns its creation date. Review time lost to tracking and the observed angle ranges with the patient before drawing conclusions.

## After exercise

In the patient session summary, choose a pain rating from 0 (no pain) to 10 (worst imaginable pain) and a difficulty rating from 1 (very easy) to 5 (very hard). Either question can be skipped. Add a comment if useful. Save the session to submit these answers. Recovery drafts contain measurements only. There is no automatic clinical escalation based on a rating.

## Therapist follow-up

Open the patient’s History and select Record review on the session. Private therapist notes stay in the clinical record and appear in the full therapist PDF. Use Message to patient only for text the patient should see. Save review publishes that message to Therapist follow-up. The patient sees the latest 30 messages, including new messages about older sessions. Connected devices need the same clinic and an internet connection.

## Reading recovery graphs

Therapists open Progress from the patient profile and can narrow the date range. Patients open Recovery trends under My exercises. Select an exercise, side and measure. Each graph shows up to 12 matching sessions. The patient selection is drawn from the most recent 30 saved sessions. Choose View session values for dates and values.

The graphs show pain, difficulty, percentage of the assigned repetitions completed or average camera angle change per completed rep. Sessions have equal horizontal spacing regardless of elapsed time. A skipped rating leaves a gap. Targets and camera position can change between sessions, so use the graphs alongside the clinical assessment.

## Your first session

The Android welcome screen and clinic sign-in explain how to activate an account. My exercises has a guide you can reopen. Select Set up camera to see where to put the phone for that exercise. The example shows the assigned front or side view.

## Calibrating a session

Keep one person in view and use the side and camera orientation shown for the assigned exercise. Place the three highlighted joints inside the dashed frame. Keep the device steady and hold the prescribed starting position. Personal start shows the median estimated angle and the variation during the hold. Confirm the view with the therapist. A stable reading alone cannot verify the selected side or starting position.

The live display shows absolute change from this baseline. If framing changes, pause, check the view and repeat the hold. A new hold refreshes the live reference on resume. The initial baseline remains with the session. Camera calibration leaves prescribed boundaries and rep rules unchanged. If the start boundary is unreachable, ask the therapist to review the setup and plan.
