# PhysioMotion AI report verification

Reviewed against `PhysioMotion_AI_1 (1).pdf` and the current PhysioMotion source tree.

## Report structure

The report follows a suitable college project format. It includes the title page, certificate, declaration, acknowledgement, contents, abstract, introduction, system study, design and development, testing and implementation, conclusion, future enhancement, bibliography and appendices. The sample input and output sections match the application's main workflow.

## Corrections before submission

1. Replace release `0.23.0` with the current release `0.24.0`.
2. Replace source revision `102f4c8` with the current GitHub merge commit `5290e89`.
3. Add the persistent offline login and account switching feature to the implementation and testing chapters.
4. Keep the statement that physical observer agreement and clinical effectiveness are unverified. The current automated tests verify software behavior with generated landmarks.
5. Keep the report's distinction between offline SQLite and connected PostgreSQL. The clinic ZIP does not create a server by itself. It is deployed on a Linux host with Docker and HTTPS.
6. Replace sample placeholders, fictional patient names and synthetic screenshots with your approved demonstration records or clearly label them as synthetic.
7. Verify the guide name, student name, registration number, department, academic year and institution before printing.

## Screenshot map

Use the existing generated previews for the following figures. They contain synthetic records and should be labelled “Synthetic demonstration” in the report.

### Appendix D, sample input

| Figure | Use this image | Status |
|---|---|---|
| D.1 Offline Clinic Setup | Capture the first APK screen with **Set up a separate offline clinic** expanded. | Capture on the phone. No existing preview shows the Android onboarding page. |
| D.2 Therapist Plan Editor | `frontend/preview-plans1440.png` | Available |
| D.3 Patient Routine | `frontend/preview-portal390.png` | Available |
| D.4 Camera Placement | `frontend/preview-placement390.png` | Available |

### Appendix F, sample output

| Figure | Use this image | Status |
|---|---|---|
| F.1 Exercise Guide | `frontend/preview-portal390.png`, cropped around Movement guide and Play guide | Available |
| F.2 Calibration | `frontend/preview-calibration390.png` | Available |
| F.3 Live Cues | `frontend/preview-cue390.png` | Available |
| F.4 Session Results | `frontend/preview-feedback390.png`, together with the top of the results screen if you capture it on the phone | Partly available |
| F.5 Session History | `frontend/preview-week390.png`, showing All saved attempts and the report section | Available |

### Additional recommended figures

| Figure | Use this image | Purpose |
|---|---|---|
| G.1 Login and activation | `frontend/preview-login390.png` and `frontend/preview-activation390.png` | Account roles and patient activation |
| G.2 Therapist dashboard | `frontend/preview-dashboard1440.png` | Motion Lab navigation |
| G.3 Incorrect movement cue | `frontend/preview-formCue390.png` | Excluded repetition and corrective guidance |
| G.4 Tracking loss | `frontend/preview-lost390.png` | Camera confidence feedback |
| G.5 Voice and rest timer | `frontend/preview-rest390.png` | Spoken coaching controls and rest countdown |
| G.6 Patient recovery graph | `frontend/preview-trends390.png` or `frontend/preview-progress390.png` | Progress visualization |

## How to cite the local images in the report

Copy the selected PNG files into a report folder such as `figures/`. Do not link the report to a temporary workspace path. Use captions such as `Fig D.2 Therapist plan with synthetic test patient` and mention the data is fictional. Crop browser chrome or unrelated controls only when the crop does not remove a label needed to understand the screen.

## Evidence table

| Claim | Evidence available | Report wording |
|---|---|---|
| 30 exercises | Catalog check passed for 30 movements and 60 guide files | Verified catalog |
| Automated behavior | 327 frontend tests and 18 backend tests passed | Software test result |
| Camera model | Bundled MediaPipe Pose Landmarker and on-device inference | Implementation description |
| Offline clinic | Android local Django service with SQLite | Architecture description |
| Connected clinic | Django service, PostgreSQL and Caddy HTTPS deployment files | Deployment design |
| Clinical accuracy | No physical observer study completed | State as future validation |
