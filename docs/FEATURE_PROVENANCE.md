|Feature|Reference|Rights|Integration|Contribution|Verification|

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
