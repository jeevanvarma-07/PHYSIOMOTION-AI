# Data flow

## Connected clinic 0.7.0

ClinicActivity opens a separate HTTPS view without the local phone bridge. Caddy forwards requests to Django. PostgreSQL holds the shared records and cache. Visible clients check authorized state every ten seconds using conditional requests. The server locks the patient row for plan and report writes. Offline records never merge into the shared database.

Camera.jsx owns each stream and pose model. On interruption it pauses the active clock, queues progress and clears confirmation. A detached request stops any stream that resolves late. Android defers a pending permission grant until resume and sends a background event on stop. Page hiding also closes capture.

FormMonitor reads accepted frames after Motion.sample. It uses three to five stable initial readings and records the largest same-direction change sustained across at least 250 ms and three readings. A lost auxiliary landmark invalidates the check for that rep. Rep counting remains independent. Only the numeric formChange field accompanies each completed rep. No new frame or coordinate storage is required.

The camera uses the assigned template’s landmarks, image-plane angle direction and configured thresholds. Movements can share a joint triplet. The therapist verifies orientation and exercise identity. Offline guides come from frontend/public/movements and do not supply frames to the tracker.

The camera queues snapshots after completed reps and pauses. SessionDraft accepts progress for the same token only when earlier events remain intact and elapsed time, tracking frames, losses and partial counts do not regress. A stopped summary cannot return to active tracking. Reopening creates a fresh Motion engine with the prior events and counters.

Migration 0004 adds SessionDraft. The draft endpoint checks the same patient, author access, consent and active plan as a session save. It stores validated measurements without comments and removes expired copies on the next authorized draft operation. Saving deletes the matching draft in the same transaction. A retry with identical normalized data, author, patient, plan and token returns the existing entry ID.

The Android activity copies versioned assets into private storage. Chaquopy runs Django on a random loopback port. Requests require the matching host and a process-specific HttpOnly cookie. SQLite and the Django key live outside the versioned runtime so app updates can reuse them.
React/Vite → same-origin Django session and CSRF middleware → assigned DoctorProfile and Hospital → SQLite. WhiteNoise serves frontend/dist. Only clinic.py and restricted Django admin are routed. Upstream WebSockets and views are disconnected. PatientProfile holds current details. Entry retains each edit, assessment, plan, session and review. Parent links identify predecessor, immutable prescription or reviewed session. Session UUIDs deduplicate retries. Audit stores actor, action and subject ID. Reports use ReportLab in memory.

Camera.jsx owns media lifetime and a single frame loop. MediaPipe Pose Lite processes up to two people to reject ambiguous frames. motion.js projects normalized coordinates to pixel space and takes the included angle at the middle point. Hip-knee-ankle increases on extension, shoulder-elbow-wrist decreases on flexion, hip-shoulder-elbow increases on abduction. These are projected angles. Only visibility ≥0.65 and in-frame coordinates qualify. Side and view require human confirmation.
A 60 ms exponential filter drives a 120 ms start dwell, 2° departure margin, target dwell of at least 100 ms and 120 ms return dwell. Missing landmarks, pauses and gaps over 350 ms clear incomplete cycles. Speed uses elapsed active seconds. Mean speed uses absolute angular travel. Hold includes time before departure through the return margin. A set is a group of counted reps. No forced rest.
API references: [Django CSRF](https://docs.djangoproject.com/en/5.2/howto/csrf/) and [Google Pose Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker/web_js).
Version 2 adds a normalized joint-spacing and continuity check ahead of the repetition engine. After rejection it needs 200 ms of consistent frames. The projected torso axis is filtered with a 100 ms time constant. Only aggregate reason counts and per-rep peak torso changes are saved. See docs/EVALUATION.md for baseline rules.

PortalAccess links a patient account to the issuing doctor and hospital. portal.py builds a separate response with current assignments and up to 30 session summaries. Both roles share the session validator. The server determines the author and checks plan ownership before saving.

Each multi-exercise revision has a fresh bundle identifier and ordered movement entries. The first entry anchors edits. A new revision validates all movements before writing any rows inside the request transaction. Removed rows get an archived successor. Sessions retain the original plan entry ID.

Patient attendance projects the plan ID, save timestamp and rep count for current scheduled assignments from the past 15 days. The extra day covers partial local dates. The browser groups the last 14 calendar dates including today. Session history keeps its separate 30-entry limit.

Camera.jsx displays liveCue.js output while the session runs. A frame stall over 350 ms suppresses the last angle and replaces movement cues with a tracking message. Current torso change drives the live threshold cue. The session record retains peak change for review.

The setup check requires accepted angle estimates within a 5° span for 700 ms. Gaps longer than 350 ms and rejected frames reset the interval. A 5% frame inset is an advisory framing aid. Setup does not adjust prescribed targets or the motion counting algorithm.

Benchmark runs entirely in the therapist browser. Replay inputs are generated in memory. The empty-scene model instance closes after each run or page exit. Report downloads use local browser blobs. No patient data enters the benchmark.

Benchmark holds trial results in component memory. The trial bypasses patient session saving and has no prescribed rep cap. Camera cleanup precedes the observer form. Downloaded summaries omit landmarks, video, identifiers and device labels. The export does not authenticate the origin of the stream.
