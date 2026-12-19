# PROJECT: PHYSIOMOTION AI

## 1. YOUR ROLE

Act as a senior full-stack software engineer, computer vision engineer,
software architect, UI/UX designer, QA engineer and security engineer.

You are responsible for developing PhysioMotion AI into a properly
engineered, functional rehabilitation management and exercise
assessment application.

This is NOT a throwaway college demo, mockup, landing page,
dashboard template or proof of concept with simulated functionality.

The application is intended to evolve into a real product used by
physiotherapists and rehabilitation clinics after appropriate
technical, clinical, privacy and regulatory validation.

Build working functionality, not placeholder buttons, fake AI
predictions, random statistics or hardcoded outputs.

However, do not represent unvalidated software as clinically approved.

## 2. PROJECT INFORMATION

Product name:
PhysioMotion AI

Academic title:
AI-Powered Physical Rehabilitation and Real-Time Exercise
Assessment System Using Computer Vision

Product tagline:
Intelligent Movement. Measurable Progress.

Primary purpose:
Assist physiotherapists in managing rehabilitation plans, monitoring
patient exercise performance, estimating movement parameters and
tracking rehabilitation progress using an ordinary camera.

## 3. PROBLEM STATEMENT

Patients undergoing physical rehabilitation may have difficulty
performing exercises according to their physiotherapist's instructions.

Physiotherapists may also spend significant time manually recording
exercise repetitions, movement observations, assessments and
rehabilitation progress.

Develop an integrated platform that combines rehabilitation
management with real-time camera-based movement analysis.

The platform must assist qualified professionals rather than replace
them or independently prescribe treatment.

## 4. DEVELOPMENT CONSTRAINTS

- One primary developer using AI coding agents.
- Approximately one month for initial development.
- Developer has limited daily availability.
- Zero additional software subscription budget.
- Development hardware:
  Intel Core i5, RTX 4060 8GB VRAM, 32GB RAM.
- Must work on a normal Windows computer.
- Core functionality must not require paid external APIs.
- Prioritize local processing and offline operation.
- Use established, appropriately licensed open-source libraries.
- Do not train a large deep learning model from scratch.
- Avoid unnecessary microservices and infrastructure complexity.
- Do not expose the application publicly by default.

Build a reliable core application before implementing enhancements.

## 5. INTENDED PRODUCT WORKFLOW

The complete workflow should be:

1. Physiotherapist logs in.
2. Physiotherapist registers a patient.
3. Physiotherapist records an initial assessment.
4. Physiotherapist creates a rehabilitation plan.
5. Physiotherapist assigns supported exercises.
6. Physiotherapist configures individualized exercise targets.
7. Patient opens an assigned exercise session.
8. Application checks camera setup and tracking quality.
9. Patient performs the assigned movement.
10. AI detects and tracks body landmarks.
11. Movement analysis engine measures the relevant joint angle.
12. Repetition engine identifies completed movements.
13. Velocity engine estimates movement speed.
14. Feedback engine compares observed performance with assigned targets.
15. Session measurements are saved securely.
16. Physiotherapist reviews the session and progress charts.
17. Physiotherapist can approve observations and adjust future plans.
18. Application generates an exportable rehabilitation report.

Do not automatically diagnose injuries, prescribe exercises,
increase exercise intensity or make medical decisions.

## 6. TECHNOLOGY STACK

Use a maintainable modular architecture.

Frontend:
- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui or equivalent accessible components
- Recharts
- TanStack Query where appropriate

Backend:
- Python
- FastAPI
- Pydantic
- SQLAlchemy
- Alembic database migrations

Database:
- SQLite for initial single-clinic local deployment
- Architecture should permit migration to PostgreSQL later

Computer vision:
- MediaPipe Pose Landmarker
- @mediapipe/tasks-vision for browser-based pose estimation
- OpenCV where genuinely required

Movement analysis:
- TypeScript or Python as appropriate
- Vector mathematics
- Robust signal smoothing
- Finite-state machines
- Timestamp-based velocity measurement

Machine learning:
- Pretrained MediaPipe pose-estimation model
- Optional future exercise recognition classifier using scikit-learn
  only when appropriate labeled data is available

Testing:
- Vitest
- Pytest
- Playwright

Reporting:
- Generate actual downloadable PDF reports using a suitable library.

Version control:
- Git

Deployment:
- Local browser-based application first.
- Optional desktop packaging after the core application is stable.

Use compatible, stable dependency versions and lock dependencies.
Verify relevant APIs against official documentation.

Do not unnecessarily add an LLM, RAG system, cloud service,
vector database or chatbot.

## 7. SYSTEM ARCHITECTURE

Organize the repository approximately as:

physiomotion-ai/
    frontend/
        src/
            components/
            pages/
            layouts/
            features/
                authentication/
                dashboard/
                patients/
                assessments/
                exercise-library/
                rehabilitation-plans/
                rehabilitation-sessions/
                movement-analysis/
                analytics/
                reports/
                settings/
            computer-vision/
            movement-engine/
            hooks/
            services/
            types/
            utils/
        public/
            models/
        tests/
    backend/
        app/
            api/
            core/
            models/
            schemas/
            services/
            repositories/
            security/
            database/
        migrations/
        tests/
    docs/
    scripts/
    AGENTS.md
    README.md
    PRD.md
    ARCHITECTURE.md
    ROADMAP.md
    TASKS.md
    PROJECT_STATE.md
    TESTING.md
    CHANGELOG.md
    SECURITY.md
    CLINICAL_VALIDATION.md
    THIRD_PARTY_LICENSES.md
    .env.example
    .gitignore

Adapt the structure where justified.

Do not create unnecessary complexity merely to match the folder list.

Separate the core movement analysis engine from the UI so that it
can be independently tested using recorded landmark sequences.

## 8. USER ROLES

Implement role-based access control.

Administrator:
- Manage clinic settings.
- Manage authorized accounts.
- Manage exercise templates.
- Review audit logs.
- Configure backup and restore.

Physiotherapist:
- Manage assigned patients.
- Record assessments.
- Create rehabilitation plans.
- Configure exercise targets.
- Review exercise sessions.
- Review and export progress reports.

Patient:
- View authorized exercise assignments.
- Perform an exercise session.
- View permitted personal progress information.

For the first release, a therapist-supervised patient session on the
clinic computer is sufficient.

Separate remote patient login and internet-based access must be
considered an advanced feature, not a prerequisite for the MVP.

Enforce authorization on the server, not only through hidden UI links.

## 9. APPLICATION DESIGN

Create a modern, professional healthcare software interface.

The interface must look like a polished commercial product with
its own original visual identity.

Design goals:
- Clean clinical appearance.
- Excellent readability.
- Minimal unnecessary decoration.
- Responsive layouts.
- Consistent typography.
- Clear hierarchy and navigation.
- Accessible color contrast.
- Large, readable controls during exercise sessions.

Suggested color palette:
- Primary: deep navy
- Secondary: teal
- Background: soft neutral white
- Success: green
- Attention: amber
- Error: red

Use meaningful status labels and icons alongside colors.

Navigation:
- Dashboard
- Patients
- Assessments
- Exercise Library
- Rehabilitation Plans
- Live Assessment
- Session History
- Progress Analytics
- Reports
- Settings

Every visible button must either perform its intended function or
be clearly marked as unavailable with a reason.

Do not display invented patient statistics, accuracy percentages,
clinical scores or recovery predictions.

Provide a separate, clearly labeled demo dataset for testing.

## 10. DASHBOARD

Build a functional dashboard using actual database queries.

Display:
- Total registered patients.
- Active rehabilitation plans.
- Completed sessions.
- Upcoming or scheduled sessions.
- Patients awaiting therapist review.
- Recent rehabilitation activity.
- Exercise completion trends.
- Quick actions for registering patients and starting sessions.

Handle empty states correctly when the database contains no records.

All displayed metrics must originate from actual stored records.

## 11. PATIENT MANAGEMENT

Implement complete patient registration, viewing, updating and
archiving functionality.

Patient profile fields:
- Unique patient ID.
- Name.
- Date of birth or relevant age information.
- Contact details, only when necessary.
- Assigned physiotherapist.
- Relevant rehabilitation history.
- Affected body area.
- Clinician-entered condition or injury information.
- Rehabilitation goals.
- Initial assessment date.
- Relevant notes.
- Consent status.

Patient profile tabs:
- Overview
- Assessments
- Rehabilitation Plan
- Exercise History
- Progress
- Reports

Include:
- Search.
- Filtering.
- Sorting.
- Field validation.
- Duplicate record warnings.
- Archiving rather than accidental permanent deletion.
- Access controls.

Avoid collecting unnecessary sensitive personal information.

## 12. INITIAL ASSESSMENT MODULE

Allow physiotherapists to manually record:
- Patient-reported discomfort or pain.
- Mobility observations.
- Relevant joint or body area.
- Clinician-measured range of motion.
- Functional movement observations.
- Strength assessment entered by the clinician.
- Rehabilitation restrictions.
- Treatment notes.
- Baseline measurements.

Clearly distinguish clinician-entered measurements from
camera-estimated measurements.

Do not infer clinical diagnoses from these values.

Maintain assessment history instead of overwriting previous
assessments without a revision record.

## 13. EXERCISE LIBRARY

Create a data-driven exercise library.

Each exercise template must include:
- Unique exercise ID.
- Exercise name.
- Description.
- Relevant body region.
- Required camera orientation.
- Required landmarks.
- Supported body side.
- Movement measurement method.
- Whether target angle increases or decreases.
- Therapist-editable target range.
- Therapist-editable repetition target.
- Optional hold duration.
- Optional movement speed targets.
- Tracking quality requirements.
- Setup instructions.
- Template version.
- Validation status.

Initially support THREE exercise measurement templates:

1. Seated knee extension.
2. Seated elbow flexion.
3. Shoulder abduction.

These are supported movement-analysis templates, not treatment
recommendations for particular injuries.

Only a qualified physiotherapist may determine whether an exercise
is appropriate for an individual patient.

Do not assign fixed rehabilitation targets to real patients.

Include synthetic demonstration configurations for technical
testing that are explicitly marked as non-clinical examples.

Make the exercise engine extensible so that additional templates
can be added without rewriting the entire application.

## 14. REHABILITATION PLAN MANAGEMENT

Allow a physiotherapist to create a patient-specific plan containing:
- Plan name.
- Rehabilitation goals.
- Assigned exercises.
- Prescribed repetitions and sets entered by the therapist.
- Individual movement targets.
- Selected body side.
- Therapist instructions.
- Relevant restrictions.
- Start date.
- Review date.
- Plan status.

Plan statuses:
- Draft
- Active
- Paused
- Completed
- Archived

A patient must not be able to independently modify prescribed targets.

Keep a version history of plan modifications.

Historical session measurements must remain linked to the target
configuration that existed when the session was performed.

## 15. REAL-TIME CAMERA AND AI ENGINE

This is the central functionality of the product.

Implement genuine camera-based pose estimation using MediaPipe.

Requirements:
- Request camera permission explicitly.
- Allow the user to select a camera.
- Show a live video preview.
- Overlay detected body landmarks and skeletal connections.
- Support appropriate front-facing or side-facing camera setups.
- Track one intended person at a time.
- Report tracking confidence.
- Detect missing or unreliable required landmarks.
- Handle a person leaving the camera frame.
- Pause measurement when tracking becomes unreliable.
- Stop camera processing when the session ends or page closes.

Perform pose inference locally in the browser when possible.

Do not transmit patient video to a server or external AI API.

Self-host required model and WASM assets where permitted by their
licenses so that operation can continue without internet access.

Use video timestamps or a monotonic clock for all measurement
calculations.

Prevent multiple simultaneous inference loops.

Optimize processing for a responsive user experience.

Measure actual frame rate and inference latency on the development
computer rather than inventing performance numbers.

## 16. CAMERA SETUP AND CALIBRATION

Before beginning an exercise session, display a setup screen.

Check:
- Camera availability.
- Patient visibility.
- Required body landmarks.
- Camera orientation for the selected movement.
- Adequate tracking stability.
- Required body side.
- Whether the relevant joints remain inside the frame.

Give clear setup feedback when measurements are unreliable.

Do not claim that the camera can automatically validate all
physical setup conditions.

Explain that camera position, occlusion, clothing, lighting and
out-of-plane movement can affect pose measurements.

Do not begin measuring until required tracking-quality conditions
are met.

## 17. JOINT ANGLE ESTIMATION

Implement reusable joint angle calculation functions.

For three relevant landmarks A, B and C, calculate the angle at B
using the angle between vectors BA and BC.

Formula:

u = A - B
v = C - B

angle = acos(
    clamp(dot(u,v) / (magnitude(u) * magnitude(v)), -1, 1)
) * 180 / pi

Requirements:
- Reject invalid or missing coordinates.
- Prevent division by zero.
- Reject low-confidence inputs.
- Correct normalized image coordinates for aspect ratio before
  computing 2D image-plane angles.
- Correctly handle left and right body sides.
- Use configurable landmark definitions per exercise.
- Smooth measurement noise.
- Preserve sufficient responsiveness for movement analysis.
- Avoid using stale measurements after tracking loss.

Example measurement definitions:
- Knee angle: hip, knee, ankle.
- Elbow angle: shoulder, elbow, wrist.
- Shoulder abduction: suitable torso and upper-arm landmarks.

Document the precise angle convention for each exercise.

Do not confuse an anatomical flexion angle with the geometric
included angle when reporting results.

Clearly label camera-derived angles as estimates.

Do not claim laboratory-grade or clinical-grade measurement accuracy
without appropriate validation.

## 18. AUTOMATIC REPETITION COUNTING

Develop a genuine repetition counting algorithm.

Do not count repetitions by simply checking whether one angle
threshold has been crossed.

Use an exercise-specific finite-state machine.

Possible states:
- Waiting for valid tracking.
- Ready.
- Moving toward target.
- Target reached.
- Returning.
- Repetition completed.
- Paused.

Requirements:
- Define starting and ending movement regions from the therapist's
  saved configuration.
- Use hysteresis to prevent double counting near thresholds.
- Support minimum stable-frame or time requirements.
- Detect incomplete repetitions.
- Avoid counting random movement as a completed repetition.
- Avoid counting repetitions while tracking is lost.
- Reset incomplete states appropriately after an interruption.
- Handle both increasing-angle and decreasing-angle exercises.
- Support optional hold duration.
- Record completed repetition events with timestamps.

Write deterministic unit tests using synthetic motion sequences.

Include tests for:
- Normal completed repetitions.
- Partial repetitions.
- Noisy movement.
- Repeated threshold crossings.
- Tracking interruptions.
- Slow and fast movement.
- Camera or session pause.
- Left and right side configurations.

## 19. REPETITION VELOCITY ANALYSIS

Implement movement velocity estimation using timestamps.

Angular velocity:

angular_velocity =
    change_in_smoothed_joint_angle / elapsed_time_in_seconds

Track:
- Repetition duration.
- Average angular velocity where meaningful.
- Peak measured angular velocity.
- Movement and return phase duration.
- Optional target hold duration.
- Estimated movement range during each repetition.

Use consistent units, such as degrees per second.

Handle:
- Uneven frame intervals.
- Missing frames.
- Invalid timestamps.
- Tracking loss.
- Measurement noise.

Do not calculate velocity across missing or invalid tracking periods.

Do not label movements medically dangerous solely because a camera
measurement differs from the configured movement target.

## 20. EXERCISE ASSESSMENT AND FEEDBACK

Create a transparent, explainable assessment engine.

Compare measured movement parameters against:
- The assigned range-of-motion target.
- Repetition requirements.
- Clinician-configured movement speed targets.
- Hold requirements.
- Tracking confidence.

Provide factual, concise feedback such as:
- "Target reached."
- "Movement below assigned target."
- "Repetition incomplete."
- "Tracking unavailable."
- "Move into the camera frame."
- "Session paused."

Only use movement-specific instructions already approved by
the physiotherapist.

Do not encourage users to force movement beyond comfortable limits.

Allow users to pause or stop immediately.

If a patient reports pain, dizziness or other concerning symptoms,
provide a clear stop-session action and direct them to appropriate
professional assistance. Do not diagnose the cause.

Distinguish:
- Session tracking reliability.
- Exercise target completion.
- Exercise adherence.
- Clinician-reviewed performance.

Do not combine these into an invented "recovery percentage."

## 21. LIVE EXERCISE SESSION INTERFACE

The session interface must contain:

Main camera area:
- Live video.
- Skeleton overlay.
- Relevant joint angle visualization.
- Tracking quality indicator.

Information panel:
- Exercise name.
- Assigned body side.
- Current estimated joint angle.
- Configured movement targets.
- Repetition counter.
- Set counter if applicable.
- Session duration.
- Movement velocity.
- Current exercise feedback.

Controls:
- Start.
- Pause.
- Resume.
- Stop.
- End session.
- Camera selection.
- Optional audio feedback toggle.

Include a large visible stop button.

Store actual exercise events and measurements.

Never generate fake motion data in normal operation.

## 22. SESSION HISTORY

Every exercise session should record:
- Patient ID.
- Rehabilitation plan ID and version.
- Exercise template ID and version.
- Assigned session configuration.
- Session start and end times.
- Completion status.
- Completed and incomplete repetitions.
- Estimated movement range.
- Measurement confidence summary.
- Tracking interruption duration.
- Relevant velocity statistics.
- Patient-entered comments, when appropriate.
- Therapist review status.
- Clinician notes.
- Algorithm and model version.

Raw patient camera recordings must not be stored by default.

Persist only the measurements required for the intended feature.

Do not overwrite original captured measurements silently.

If a therapist corrects or annotates an observation, retain the
original measurement and an audit record of the change.

## 23. PROGRESS ANALYTICS

Create patient-specific progress visualizations using stored data.

Include:
- Exercise completion over time.
- Session attendance and adherence.
- Estimated range of motion over time.
- Repetition duration trends.
- Movement velocity trends.
- Comparison of selected sessions.
- Clinician-entered baseline versus recent observations.
- Tracking reliability trends.

Display dates, units and missing-data indicators.

Distinguish different exercise templates and target configurations.

Avoid comparing measurements collected under incompatible camera
setups without clearly identifying the limitation.

Do not generate medical recovery predictions without validated evidence.

## 24. REPORT GENERATION

Generate real downloadable PDF reports.

Include:
- Clinic details.
- Patient identifier.
- Assigned physiotherapist.
- Relevant assessment information.
- Rehabilitation plan.
- Session date range.
- Exercise completion summary.
- Measurement charts.
- Clinician notes.
- Measurement limitations.
- Therapist review status.
- Report generation timestamp.

Clearly label reports as clinician-supporting documents containing
camera-estimated measurements.

Do not describe automatically generated reports as clinically
approved until reviewed by an authorized professional.

Support print-friendly layouts.

## 25. DATABASE DESIGN

Design normalized database tables with appropriate relationships.

Suggested entities:
- users
- roles
- clinics
- patients
- patient_consents
- assessments
- exercise_templates
- exercise_template_versions
- rehabilitation_plans
- rehabilitation_plan_versions
- assigned_exercises
- exercise_sessions
- repetition_measurements
- session_measurements
- therapist_reviews
- reports
- audit_logs
- application_settings

Requirements:
- Primary keys.
- Foreign keys.
- Appropriate indexes.
- Database constraints.
- Safe transactions.
- Timezone-aware timestamps.
- Versioned migrations.
- Testable repositories and services.

Do not store high-frequency video or landmark data indefinitely
unless there is a specific approved purpose.

## 26. API REQUIREMENTS

Implement documented REST endpoints for:
- Authentication and session management.
- Patient management.
- Assessment management.
- Exercise templates.
- Rehabilitation plans.
- Session creation and completion.
- Repetition measurement storage.
- Session history.
- Therapist review.
- Progress analytics.
- Report generation.
- Clinic settings.

Use:
- Request and response schemas.
- Input validation.
- Consistent error responses.
- Pagination where appropriate.
- Authentication and authorization checks.

Validate session ownership and plan relationships on the backend.

Prevent patient records from being accessed by unauthorized users.

Reject duplicate session events safely.

Use actual database transactions when saving session results.

## 27. SECURITY AND PRIVACY REQUIREMENTS

Treat all patient information as sensitive.

Implement:
- Secure password hashing using Argon2id or another appropriate
  modern password-hashing algorithm.
- Secure session management.
- Role-based access controls.
- Server-side authorization.
- Protection against SQL injection.
- Appropriate CSRF protection.
- Restricted CORS configuration.
- Login rate limiting.
- Input validation.
- Safe file handling.
- Audit logging.
- Secure backup and restore procedures.
- Session expiry.
- Data retention and deletion policies.

Never:
- Store plaintext passwords.
- Hardcode production credentials.
- Publish patient information in GitHub repositories.
- Send patient data to cloud coding agents.
- Include sensitive patient information in application logs.
- Enable third-party telemetry by default.
- Expose the application to the public internet without proper
  deployment security.

Use synthetic patient records during development and automated tests.

Document encryption-at-rest limitations of the chosen local
database architecture and how real deployments must address them.

Document appropriate consent and privacy procedures.

Do not claim legal, privacy or medical-device compliance simply
because basic security features are implemented.

## 28. CLINICAL SAFETY AND RELEASE CONTROLS

The application is an exercise measurement and rehabilitation
management support tool.

It must not:
- Diagnose medical conditions.
- Independently prescribe treatment.
- Determine exercise suitability.
- Recommend increasing treatment intensity automatically.
- Guarantee recovery.
- Replace a physiotherapist's professional judgment.
- Claim accuracy that has not been measured.

Maintain a clearly visible validation status in development builds.

Separate:
- Demo mode using synthetic information.
- Development testing.
- Supervised pilot use after required approvals.
- Clinical release after appropriate validation and applicable
  regulatory and privacy requirements have been addressed.

Do not enable unsupervised clinical use in the initial release.

Include documentation of:
- Intended use.
- Intended users.
- Supported exercises.
- Known failure conditions.
- Measurement limitations.
- Residual risks.
- Validation evidence.
- Incident reporting process.
- Release readiness criteria.

## 29. TESTING AND VALIDATION

Write real automated tests throughout development.

Unit tests:
- Joint angle mathematics.
- Coordinate normalization.
- Signal smoothing.
- Timestamp calculations.
- Rep counting.
- Velocity estimation.
- Tracking-loss behavior.
- Feedback classification.
- Input validation.

Backend integration tests:
- Authentication.
- Patient CRUD.
- Rehabilitation plan creation.
- Access control.
- Session persistence.
- Analytics calculations.
- Report generation.
- Database migrations.

End-to-end tests:
1. Login.
2. Register patient.
3. Create assessment.
4. Create rehabilitation plan.
5. Assign exercise.
6. Start exercise session.
7. Process deterministic test motion sequence.
8. Save completed session.
9. View patient progress.
10. Export report.

Test additional conditions:
- Camera permission denied.
- Camera disconnected.
- Person leaves frame.
- Low landmark confidence.
- Incorrect exercise camera orientation.
- Browser refresh during session.
- Database failure.
- Unauthorized record access.
- Empty data states.

Real-world technical evaluation:
- Compare camera-estimated angles against independently obtained
  reference measurements.
- Compare repetition counts against manually annotated observations.
- Evaluate performance under different camera positions and lighting.
- Record measurement error, counting error, tracking availability,
  frame rate and latency.
- Report unsuccessful cases honestly.

Clinical validation must be designed with qualified
physiotherapists and any required ethics or regulatory processes.

Never invent test results or clinical accuracy percentages.

## 30. IMPLEMENTATION PHASES

PHASE 1: Foundation
- Repository initialization.
- Design system.
- Frontend and backend setup.
- Database schema.
- Authentication.
- Patient management.
- Basic assessments.

PHASE 2: Core AI engine
- Camera integration.
- MediaPipe pose estimation.
- Skeleton rendering.
- Tracking confidence checks.
- Joint angle estimation.
- Establish working tests before proceeding.

PHASE 3: Exercise assessment
- Data-driven exercise templates.
- Rehabilitation plan configuration.
- Three supported exercise measurement templates.
- Rep counting.
- Velocity analysis.
- Movement feedback.
- Session saving.

PHASE 4: Complete product workflow
- Session history.
- Patient progress analytics.
- Therapist reviews.
- PDF reporting.
- Local backup tools.
- UI refinements.

PHASE 5: Verification and release preparation
- Automated test coverage.
- Manual camera testing.
- Security review.
- Performance measurements.
- Documentation.
- Installation and startup scripts.
- Demo dataset.
- Known limitations.
- Clinical validation plan.

OPTIONAL FUTURE ENHANCEMENTS
Only implement after the core release is reliable:
- Remote rehabilitation portal.
- Patient mobile application.
- Tamil and Malayalam interface.
- Voice-guided sessions.
- Exercise recognition model.
- More supported movements.
- Secure synchronization between clinic and patient devices.
- Multi-clinic deployment.
- Advanced rehabilitation visualization.

Do not sacrifice core functionality for optional features.

## 31. DEFINITION OF DONE

A feature is considered complete only when:
- Its actual functionality is implemented.
- Its frontend and backend are connected where applicable.
- It uses actual stored or measured data.
- Input validation works.
- Required permissions are enforced.
- Loading and error states are handled.
- Relevant tests have been written and executed.
- Documentation is updated.
- No known critical defects are ignored.

Do not mark work complete based only on visual appearance.

## 32. WORKING WITH MULTIPLE AI CODING AGENTS

This repository may be developed using Antigravity, Codex,
Claude Code and other coding agents.

Maintain these shared files:

AGENTS.md:
Permanent development rules and architectural constraints.

PRD.md:
Product requirements and acceptance criteria.

ARCHITECTURE.md:
System design, data flow and important technical decisions.

ROADMAP.md:
Implementation phases.

TASKS.md:
Outstanding, active and completed tasks.

PROJECT_STATE.md:
Current working status, known problems and next steps.

TESTING.md:
Instructions to run tests and actual test results.

CHANGELOG.md:
Significant implemented changes.

SECURITY.md:
Security architecture, known limitations and deployment requirements.

CLINICAL_VALIDATION.md:
Measurement methodology, validation plan and release restrictions.

Before starting any task:
- Read the relevant project documentation.
- Inspect existing code.
- Understand current implementation.
- Check previous test results.
- Avoid unnecessary changes to working components.

After completing any task:
- Run the relevant tests.
- Update project documentation.
- Describe changes made.
- Identify remaining problems.
- Provide exact startup or verification commands.

Never overwrite unrelated working features.

## 33. DEVELOPER EXPERIENCE

Make the project easy for a beginner to run and maintain.

Provide:
- Clear README instructions.
- Windows-compatible setup guidance.
- Automated dependency installation where practical.
- Environment configuration example.
- Database migration commands.
- Development startup scripts.
- Test execution commands.
- Separate synthetic demo data setup.
- Troubleshooting instructions.

The developer should be able to start the application without
manually configuring dozens of individual services.

Keep architecture decisions documented in simple English.

## 34. EXECUTION INSTRUCTIONS

Start by inspecting the workspace.

If the repository is empty:
1. Create the product requirements document.
2. Design the system architecture.
3. Define the initial database schema.
4. Create a prioritized implementation roadmap.
5. Create AGENTS.md with permanent project rules.
6. Define MVP acceptance criteria.
7. Begin implementing Phase 1.

Do not stop after creating planning documents.

Proceed to implement working software in manageable increments.

At the end of each phase:
- Run tests.
- Fix detected failures.
- Update project status.
- Provide a short summary.
- Identify what the developer needs to verify manually.

Ask for clarification only when an essential decision cannot be
safely made using the existing requirements.

Do not require paid services or credentials for the core product.

Do not introduce breaking changes without justification.

Build PhysioMotion AI as a reliable, maintainable, transparent
and extensible product, while preserving the distinction between
a functional engineering prototype and a clinically validated
healthcare application.

BEGIN DEVELOPMENT.

How to use this prompt effectively
Don't repeatedly paste the entire master prompt into different coding agents. That will waste their context and your usage limits.

Save it in your repository as PRD.md or MASTER_PROMPT.md, and let the first coding agent create the other project documentation.

When switching to another AI coding tool, use this continuation prompt:You are continuing development of PhysioMotion AI.

Read AGENTS.md, PRD.md, ARCHITECTURE.md, TASKS.md,
PROJECT_STATE.md and the relevant source files.

Inspect the current implementation and test results.

Identify the highest-priority unfinished MVP task.

Implement that task completely, connect it to the
existing application, run the relevant tests, fix errors
and update the project documentation.

Do not rewrite working modules, introduce fake functionality
or add unnecessary dependencies.

Preserve the existing architecture and clinical safety,
privacy and security requirements.

Continue until the selected task meets its acceptance criteria.
Prompt for auditing another agent's work
Use Codex or another coding agent to independently review Antigravity's implementation.

Conduct a rigorous engineering audit of the PhysioMotion AI
repository.

Do not assume that features work merely because their UI exists.

Inspect the actual implementation and verify:

1. Camera and MediaPipe integration.
2. Joint angle calculation correctness.
3. Repetition counting and state transitions.
4. Velocity measurement accuracy.
5. Tracking-loss handling.
6. Patient data persistence.
7. Database relationships.
8. Authentication and authorization.
9. Privacy and security.
10. Frontend and backend integration.
11. Error handling.
12. Automated test quality.
13. Clinical safety restrictions.
14. Fake functionality, hardcoded data or incomplete features.

Run the available tests.

Prioritize findings as critical, high, medium or low severity.

Fix confirmed issues where possible without breaking
working features.

Update TESTING.md, SECURITY.md and PROJECT_STATE.md
with factual results and remaining limitations.

Do not invent test results or claim clinical readiness.

# PHYSIOMOTION AI
# MULTI-REPOSITORY PRODUCT DEVELOPMENT AND INTEGRATION

## 1. ROLE AND MISSION

Act as a senior full-stack software architect, computer vision
engineer, healthcare software developer, UI/UX designer,
security engineer and quality assurance engineer.

Your mission is to develop PhysioMotion AI into a comprehensive,
reliable, original and extensible rehabilitation management
and real-time exercise assessment platform.

This is not a simple college demonstration.

The product should be engineered to support eventual real-world
use by physiotherapists, rehabilitation centers and patients,
subject to appropriate clinical evaluation, privacy requirements
and regulatory review.

Every implemented feature must genuinely work.

Do not create:
- Fake AI results.
- Hardcoded progress statistics.
- Non-functional buttons.
- Placeholder clinical dashboards.
- Simulated exercise measurements presented as real measurements.
- Unsupported medical accuracy claims.

The final product must be a cohesive application, not a collection
of unrelated GitHub projects.

## 2. PRODUCT INFORMATION

Product Name:
PhysioMotion AI

Academic Title:
AI-Powered Physical Rehabilitation and Real-Time Exercise
Assessment System Using Computer Vision

Product Vision:
An intelligent rehabilitation platform combining physiotherapy
clinic management, camera-based movement analysis, personalized
exercise configurations, rehabilitation progress monitoring and
professional clinical-support reporting.

Primary users:
- Physiotherapists
- Rehabilitation clinics
- Clinic administrators
- Patients with therapist-assigned rehabilitation plans

## 3. DEVELOPMENT CONSTRAINTS

The developer is a final-semester B.Sc. Computer Science
(AI and Data Science) student.

Available hardware:
- Intel Core i5
- NVIDIA RTX 4060, 8 GB VRAM
- 32 GB RAM
- Windows PC
- Ordinary webcam or smartphone camera

Constraints:
- One-month initial development target.
- Approximately 10–25 minutes of developer supervision daily.
- Use AI coding agents extensively.
- Zero additional paid software/API subscription budget.
- Prefer local and offline operation.
- Avoid unnecessary cloud infrastructure.
- Reuse appropriately licensed existing functionality.
- Do not rewrite functioning modules without a strong reason.
- Minimize setup and dependency complexity.

The intended product must be expandable after the initial release.

## 4. PRIMARY AND REFERENCE REPOSITORIES

PRIMARY REPOSITORY:

https://github.com/onkar0127/PhysioBuddy

This is the main application foundation.

Preserve its working frontend, backend, authentication,
database relationships and clinical management workflows
where appropriate.

SECONDARY REPOSITORIES:

1. PhysioBeat AI / ScarletHacks26
https://github.com/RifatXia/ScarletHacks26

2. RehabSense
https://github.com/Ravi-Kishan-Kumar/RehabSense

3. PhysioAlign
https://github.com/Arush-O7/PhysioAlign

4. Swasthya
https://github.com/Tanmay-Mirgal/Swasthya

5. PhysioPulse
https://github.com/DevRanbir/PhysioPulse

Inspect ALL six unique repositories before selecting
components for integration.

Treat PhysioBuddy as the primary architecture.

Do not automatically merge all repositories into the main project.

## 5. REPOSITORY ACQUISITION

If the workspace is empty, clone PhysioBuddy as the primary
PhysioMotion AI project.

If PhysioBuddy has already been cloned, continue using
the existing workspace without deleting or overwriting its work.

Create a separate reference workspace outside the main product
repository containing shallow clones of the other projects.

Suggested organization:

workspace/
    PhysioMotion-AI/
        frontend/
        backend/
        docs/
        scripts/
        LICENSE
        README.md
        AGENTS.md

    reference-projects/
        PhysioBeat/
        RehabSense/
        PhysioAlign/
        Swasthya/
        PhysioPulse/

The reference-projects directory must not be committed to
the PhysioMotion AI Git repository.

Use reference repositories for inspection and evaluation.

Do not execute unknown repository scripts before reviewing them.

Do not copy:
- Environment files.
- API keys.
- Private credentials.
- Production databases.
- Patient records.
- Personal contact information.
- Unrelated generated files.
- node_modules.
- Virtual environments.
- Proprietary artwork.
- Unverified model weights.

Record the exact source commit for every repository inspected.

## 6. LICENSE AND ATTRIBUTION POLICY

Before reusing ANY external source code:

1. Inspect its LICENSE file.
2. Check any relevant file-specific license headers.
3. Check dependency, model, dataset and asset licenses separately.
4. Determine whether modification and redistribution are permitted.
5. Record the result in THIRD_PARTY_LICENSES.md.

PhysioBuddy is MIT-licensed according to its verified license file.

Other repository licenses must be independently checked.

A public GitHub repository does not automatically grant permission
to copy and redistribute its implementation.

For appropriately licensed code:
- Preserve required copyright notices.
- Preserve license notices.
- Record the original repository, commit and reused files.
- Document modifications.

For repositories without verified reuse permission:
- Treat them as conceptual and architectural references.
- Independently implement desired functionality using
  appropriately licensed tools and public technical documentation.
- Do not copy their source code, artwork or proprietary designs.

Build an original PhysioMotion AI interface.

The university project report must clearly distinguish the
existing baseline from the developer's original contributions.

## 7. INITIAL REPOSITORY AUDIT

Do not rely on README claims.

For every repository, inspect actual:
- Frontend source code.
- Backend source code.
- Database schema.
- Authentication functionality.
- API connections.
- Exercise detection logic.
- Joint angle algorithms.
- Rep counting mechanisms.
- Movement velocity calculations.
- Camera pipeline.
- Signal processing.
- Exercise configuration structures.
- Patient and therapist workflows.
- Analytics.
- Report generation.
- Unit tests.
- Integration tests.
- Installation procedures.
- External dependencies.
- License.

Classify every evaluated feature as:

1. Implemented and verified.
2. Implemented but not yet runtime-tested.
3. Partially implemented.
4. Mock or simulated.
5. Documented only.
6. Not implemented.
7. Unsuitable for integration.

Never assume that a feature works because the README mentions it.

Create docs/REPOSITORY_COMPARISON.md containing:

- Repository URL.
- Inspected commit SHA.
- License.
- Architecture.
- Actual functionality.
- Strengths.
- Weaknesses.
- External dependencies.
- Security concerns.
- Reusable modules.
- Integration complexity.
- Verification results.

Create docs/FEATURE_PROVENANCE.md containing:

Feature | Source reference | License | Integration method |
Original contribution | Test status

## 8. PRIMARY ARCHITECTURAL DECISION

Retain the PhysioBuddy foundation:

Frontend:
- React
- Vite
- Tailwind CSS

Backend:
- Django
- Django ORM
- Django Channels where necessary

Database:
- SQLite for initial local deployment

Computer Vision:
- MediaPipe Tasks Vision
- Browser-side Pose Landmarker
- OpenCV only where beneficial

Movement Analysis:
- Modular deterministic movement engine
- Vector mathematics
- Signal smoothing
- Finite-state machines
- Timestamp-based kinematic calculations

Analytics:
- Recharts or equivalent

Reports:
- ReportLab or equivalent

Testing:
- Django test framework
- Vitest
- Playwright

Do not unnecessarily migrate Django to FastAPI,
SQLite to PostgreSQL or React to Next.js.

The reference repositories use different architectures.

Adapt suitable components into the existing PhysioMotion
architecture rather than importing entire incompatible frameworks.

Prefer modular integration over a complete rewrite.

## 9. REPOSITORY-SPECIFIC INTEGRATION TARGETS

### A. PHYSIOBUDDY — PRIMARY APPLICATION FOUNDATION

Investigate and retain:

- User authentication.
- Patient management.
- Doctor management.
- Hospital administrator management.
- Super administrator functionality.
- Existing database relationships.
- Exercise library.
- Exercise assignment.
- Real-time camera workflows.
- Repetition counting foundation.
- Exercise completion tracking.
- Patient and doctor dashboards.
- Messaging, if already functional.

Known findings from preliminary inspection:

- Existing Django data model is substantial.
- Frontend production build has succeeded in an isolated test.
- Django system checks and database migrations have succeeded.
- Normal synthetic repetitions could be counted.
- Partial synthetic repetitions could be ignored.
- Low-confidence bicep-curl landmarks were incorrectly counted.
- An interrupted synthetic movement could still count as a rep.
- An isolated cross-patient assignment modification test exposed
  an object-level authorization weakness.
- Existing automated Django tests were not discovered.
- Detailed exercise-session measurements need improvement.
- Some MediaPipe assets currently depend on a CDN.

Reproduce these findings locally.

Fix all confirmed issues.

Do not introduce patient medical information until appropriate
release controls have been established.

### B. PHYSIOBEAT AI / SCARLETHACKS26

Repository:
https://github.com/RifatXia/ScarletHacks26

Investigate:

- Browser-based pose estimation.
- Lightweight motion data processing.
- Rehabilitation goal management.
- Personalized exercise configuration.
- Therapist monitoring.
- Real-time exercise guidance.
- Exercise progression workflows.
- Session and patient analytics.
- Application startup scripts.

Check whether any reference-video-based exercise creation
functionality actually exists.

Its GitHub page currently displays an MIT license;
verify the actual LICENSE file before code reuse.

Prioritize useful, compatible movement and rehabilitation
features.

Do not import unnecessary LLM agents or external API dependencies.

Any treatment progression or exercise plan changes must require
qualified physiotherapist approval.

### C. REHABSENSE

Repository:
https://github.com/Ravi-Kishan-Kumar/RehabSense

Investigate:

- Interactive body map.
- Joint selection interface.
- Exercise library.
- Camera skeleton visualization.
- Exercise tracking configurations.
- Repetition phase detection.
- Per-repetition measurement records.
- Session database design.
- Session history.
- Performance charts.
- PDF report-generation architecture.

Independently implement equivalent functionality when reuse
permission cannot be verified.

Do not use an LLM to generate medical diagnoses or automatically
prescribe the next rehabilitation exercise.

### D. PHYSIOALIGN

Repository:
https://github.com/Arush-O7/PhysioAlign

Investigate:

- MediaPipe inference inside Web Workers.
- Off-main-thread camera processing.
- One Euro filtering or comparable signal smoothing.
- Estimated 3D joint angle calculations.
- Landmark visibility requirements.
- Confidence-based measurement validation.
- Feedback debouncing.
- Hold-time tracking.
- Session data management.
- Backend authorization.
- Automated tests.
- Performance benchmarking.

Use these approaches to engineer a responsive and reliable
movement analysis pipeline.

Do not copy source code without verified permission.

Use official MediaPipe documentation and appropriately licensed
signal-processing implementations when independently developing
similar functionality.

### E. SWASTHYA

Repository:
https://github.com/Tanmay-Mirgal/Swasthya

Investigate its movement-engine architecture thoroughly.

Focus on:

- Data-driven exercise templates.
- Exercise template registry.
- Camera setup validation.
- Body landmark confidence calculation.
- Movement phase detection.
- Repetition state machines.
- Signal stabilization.
- Range-of-motion metrics.
- Exercise-specific assessment rules.
- Synthetic motion testing.
- Therapist-configured prescriptions.
- Session completion workflows.
- Rehabilitation analytics.
- Therapist review and overrides.
- Voice feedback policies.

Investigate its exercise templates for:
- Seated knee extension.
- Seated elbow flexion.
- Shoulder abduction.

These movement templates should inspire the independently
implemented PhysioMotion AI exercise engine.

Do not import unnecessary Clerk, MongoDB, Vercel,
WebRTC or cloud-service dependencies.

Do not copy unlicensed source code.

### F. PHYSIOPULSE

Repository:
https://github.com/DevRanbir/PhysioPulse

Use primarily as a reference for:

- Rehabilitation dashboard organization.
- Multilingual interfaces.
- Exercise visualization.
- Patient-facing navigation.
- Progress report layouts.
- Accessibility.

Preliminary inspection revealed:
- Demo authentication.
- In-memory patient/session storage.
- Hardcoded patient examples.
- Mock progress statistics.
- Unconnected frontend API examples.

Verify these findings.

Do not import its demonstration authentication, simulated
clinical statistics or incomplete persistence implementation.

## 10. INTEGRATION DECISION ENGINE

Before integrating any feature from another repository,
evaluate:

- Is the feature genuinely implemented?
- Does it solve a real problem for PhysioMotion users?
- Is code reuse permitted?
- Can it fit the existing architecture?
- Does it require paid services?
- Can it operate locally?
- Is integration faster than independent implementation?
- Does it increase maintenance complexity?
- Does it create privacy or clinical safety risks?
- Can it be tested?

Classify features as:

ADOPT:
Retain a working, appropriately licensed component.

ADAPT:
Modify a suitable licensed component for PhysioMotion.

REIMPLEMENT:
Create an original implementation using public documentation
and appropriately licensed libraries.

DEFER:
Useful but outside the initial release scope.

REJECT:
Insecure, incompatible, unnecessary, mock, unlicensed for reuse
or dependent on unacceptable external infrastructure.

Create docs/INTEGRATION_PLAN.md with these decisions.

Do not import duplicate authentication systems, databases,
frontend frameworks or motion engines.

There must be one coherent implementation for each responsibility.

## 11. COMPLETE PRODUCT WORKFLOW

Implement this complete working workflow:

1. Administrator initializes the clinic.
2. Administrator creates authorized physiotherapist accounts.
3. Physiotherapist logs in.
4. Physiotherapist registers a patient.
5. Physiotherapist records an initial assessment.
6. Physiotherapist creates individualized rehabilitation goals.
7. Physiotherapist creates a rehabilitation plan.
8. Physiotherapist assigns supported exercises.
9. Physiotherapist configures exercise targets and body side.
10. Patient starts an authorized exercise session.
11. Camera setup and tracking quality are checked.
12. MediaPipe detects body landmarks.
13. Motion engine estimates relevant joint angles.
14. Motion engine tracks movement phases.
15. Valid repetitions are counted.
16. Movement velocity and duration are calculated.
17. Feedback is displayed against assigned targets.
18. Session and repetition measurements are saved.
19. Patient views permitted session information.
20. Physiotherapist reviews detailed session results.
21. Physiotherapist reviews progress charts.
22. Physiotherapist can annotate and update future plans.
23. Application generates a printable rehabilitation report.

Every step must use actual application state and database records.

## 12. PATIENT AND CLINIC MANAGEMENT

Extend the existing PhysioBuddy management functionality.

Include:

ADMINISTRATION
- Clinic setup.
- Account management.
- Access roles.
- Exercise template management.
- Clinic settings.
- Audit logs.
- Backup and restore.

PATIENT MANAGEMENT
- Patient registration.
- Patient search.
- Patient profile.
- Rehabilitation history.
- Assigned physiotherapist.
- Relevant clinician-entered condition information.
- Consent status.
- Assessment history.
- Active rehabilitation plans.
- Session history.
- Progress analytics.
- Reports.

INITIAL ASSESSMENTS
Allow authorized physiotherapists to record:
- Affected body region.
- Patient-reported discomfort.
- Mobility observations.
- Clinician-measured range of motion.
- Strength assessment.
- Movement limitations.
- Rehabilitation goals.
- Treatment restrictions.
- Relevant notes.

Distinguish clinician-entered measurements from
camera-estimated measurements.

## 13. REHABILITATION PLAN ENGINE

Build individualized, versioned rehabilitation plans.

Each plan should contain:
- Patient.
- Assigned physiotherapist.
- Plan name.
- Goals.
- Start date.
- Review date.
- Assigned exercises.
- Body side.
- Target repetitions.
- Target sets.
- Movement angle targets.
- Optional movement speed targets.
- Optional hold duration.
- Therapist instructions.
- Relevant restrictions.
- Status.

Plan lifecycle:
Draft → Active → Paused → Completed → Archived.

Only authorized clinicians may change assigned treatment targets.

Preserve historical versions so previously recorded sessions
retain their original exercise configurations.

## 14. PHYSIOMOTION INTELLIGENCE ENGINE

Develop a modular camera-based movement engine.

Separate:

1. Camera capture.
2. Pose detection.
3. Landmark confidence analysis.
4. Coordinate processing.
5. Joint-angle mathematics.
6. Signal smoothing.
7. Exercise template configuration.
8. Movement-phase detection.
9. Rep counting.
10. Velocity calculation.
11. Feedback generation.
12. Session measurement persistence.

The movement engine must be independently testable without
requiring a live camera.

Prefer client-side motion analysis where practical.

Keep raw camera video in memory.

Persist only necessary session measurements rather than raw video.

## 15. EXERCISE TEMPLATE SYSTEM

Initially support THREE reliable movements:

- Seated knee extension.
- Seated elbow flexion.
- Shoulder abduction.

These are supported movement-measurement templates,
not independent treatment recommendations.

Every exercise template should define:

- Template identifier and version.
- Display name.
- Relevant body region.
- Required body landmarks.
- Supported body side.
- Required camera orientation.
- Measurement convention.
- Starting movement region.
- Target movement region.
- Movement direction.
- Repetition state machine.
- Confidence requirements.
- Optional hold requirements.
- Therapist-approved feedback.
- Validation status.

Design the architecture to support additional exercises later,
without rewriting the core engine.

Do not hardcode universal clinical exercise targets.

The physiotherapist must configure patient-specific targets.

## 16. JOINT ANGLE ANALYSIS

Implement reusable vector-based angle calculation.

Support:
- Appropriate 2D image-plane angle estimation.
- Estimated 3D world-landmark angles where useful and validated.
- Left and right movement configurations.
- Correct image aspect-ratio handling.
- Invalid coordinate rejection.
- Zero-length vector rejection.
- Landmark confidence checks.
- Consistent anatomical angle conventions.

Calculate and display:
- Current estimated angle.
- Minimum and maximum observed angles.
- Estimated movement range.
- Therapist-defined target region.

Clearly distinguish estimated camera measurements
from clinically validated measurements.

## 17. REPETITION COUNTING

Implement an exercise-specific finite-state machine.

Required states may include:
- Waiting for tracking.
- Ready.
- Moving toward target.
- Target reached.
- Returning.
- Completed.
- Paused.

Implement:
- Threshold hysteresis.
- Minimum movement stability requirements.
- Configurable movement direction.
- Partial repetition detection.
- Tracking loss handling.
- Invalid landmark rejection.
- Noise resistance.
- Duplicate-count prevention.

Lost tracking must not produce a completed repetition.

Changing exercise or body side must reset incompatible states.

Write deterministic tests for:
- Normal repetitions.
- Partial repetitions.
- Low-confidence landmarks.
- Missing frames.
- Tracking interruptions.
- Noisy measurements.
- Repeated threshold crossings.
- Slow movement.
- Fast movement.
- Pause and resume.

## 18. MOVEMENT VELOCITY AND RANGE OF MOTION

Calculate real timestamp-based movement measurements.

Angular velocity:
change in filtered angle divided by elapsed seconds.

Record:
- Estimated angular velocity.
- Average angular velocity where meaningful.
- Peak measured angular velocity.
- Repetition duration.
- Movement phase duration.
- Return phase duration.
- Optional hold duration.
- Estimated range of motion.

Handle irregular frame intervals and invalid measurements.

Do not calculate velocity across tracking interruptions.

Report actual units and measurement conventions.

Do not invent clinical movement quality scores.

## 19. TRACKING QUALITY AND CAMERA CALIBRATION

Create a dedicated camera preparation screen.

Check:
- Camera permissions.
- Camera availability.
- Correct camera selection.
- Required landmarks visible.
- Patient inside frame.
- Sufficient tracking stability.
- Appropriate camera orientation.
- Selected body side.

Provide useful setup guidance.

If reliable measurement is unavailable:
- Display tracking unavailable.
- Pause measurement.
- Prevent false rep counting.
- Avoid false feedback.
- Allow the user to reposition or stop.

Use explicit data-quality indicators.

Do not falsely guarantee that every physical setup condition
has been automatically validated.

## 20. EXERCISE SESSION INTERFACE

Develop an original professional exercise-analysis interface.

Include:

CAMERA PANEL
- Real-time camera.
- Skeleton overlay.
- Relevant joint highlights.
- Estimated angle visualization.
- Tracking quality.

LIVE MEASUREMENT PANEL
- Assigned exercise.
- Assigned body side.
- Estimated current angle.
- Target range.
- Repetition count.
- Set count.
- Angular velocity.
- Movement duration.
- Session timer.
- Current movement phase.

CONTROLS
- Start.
- Pause.
- Resume.
- Stop.
- End session.
- Camera selector.
- Optional voice feedback.

Provide a prominent stop button.

The interface must remain responsive during inference.

Use Web Workers where beneficial and supported.

## 21. EXPLAINABLE FEEDBACK

Generate feedback from measured movement and
therapist-configured targets.

Examples:
- Target reached.
- Movement below assigned target.
- Repetition incomplete.
- Tracking confidence low.
- Required joint not visible.
- Session paused.

Do not generate unsupported medical advice.

Do not encourage patients to force movement beyond comfort.

Only display therapist-approved movement instructions.

Allow the patient to report discomfort and immediately stop.

Never independently diagnose an injury or modify treatment.

## 22. SESSION PERSISTENCE

Replace completion-only tracking with actual session records.

Create or extend database entities:

- Assessments.
- Exercise templates and versions.
- Rehabilitation plans and versions.
- Assigned exercises.
- Exercise sessions.
- Repetition measurements.
- Session measurement summaries.
- Therapist reviews.
- Consent records.
- Audit logs.

Each session must store:
- Patient.
- Therapist.
- Exercise template and version.
- Rehabilitation plan and version.
- Actual assigned targets.
- Start/end timestamps.
- Completed repetitions.
- Incomplete repetitions.
- Estimated movement range.
- Velocity statistics.
- Tracking reliability.
- Tracking interruption duration.
- Completion status.
- Patient comments where appropriate.
- Therapist review status.
- Model and algorithm version.

Validate session ownership and relationships before saving.

Prevent duplicate events and inconsistent session results.

## 23. PROGRESS ANALYTICS

Use actual database records.

Implement:
- Exercise completion trends.
- Session adherence.
- Estimated joint-angle trends.
- Movement range comparison.
- Repetition duration trends.
- Angular velocity trends.
- Comparison of selected sessions.
- Clinician-entered baseline observations.
- Measurement reliability.

Support patient and date-range filtering.

Display missing-data states honestly.

Do not automatically calculate an unsupported
patient recovery percentage.

## 24. PDF REPORTING

Generate actual downloadable PDF documents.

Include:
- Clinic information.
- Patient identifier.
- Assigned physiotherapist.
- Assessment information.
- Rehabilitation goals.
- Plan summary.
- Session dates.
- Repetition measurements.
- Estimated movement ranges.
- Progress charts.
- Clinician notes.
- Measurement limitations.
- Review status.
- Report timestamp.

Reports must distinguish automatic measurements
from clinician-reviewed conclusions.

## 25. DESIGN AND USER EXPERIENCE

Create a completely original PhysioMotion AI design.

Visual direction:
- Modern healthcare software.
- Clean and professional.
- Navy, teal and neutral backgrounds.
- Accessible typography.
- Meaningful color indicators.
- Responsive layouts.
- Consistent components.
- Minimal unnecessary decoration.

Application pages:
- Login.
- Clinic dashboard.
- Patients.
- Patient details.
- Assessments.
- Exercise library.
- Rehabilitation plans.
- Camera setup.
- Live exercise assessment.
- Session summary.
- Session history.
- Progress analytics.
- Reports.
- Settings.

Use original icons, layouts and visual composition.

Do not create an exact visual copy of any reference repository
or proprietary healthcare application.

Every action must perform meaningful functionality.

## 26. SECURITY FIRST

Fix all confirmed security weaknesses in the original codebase.

Implement and test:
- Authentication.
- Role-based authorization.
- Object-level authorization.
- Patient ownership validation.
- Clinic-level access boundaries.
- CSRF protection.
- Safe input validation.
- Secure password storage.
- Session expiry.
- Login rate limiting.
- Safe WebSocket authentication.
- Secure configuration.
- Audit logging.
- Appropriate backup and restore protections.

Do not expose local development services publicly.

Do not commit databases, secrets or real patient information.

Use synthetic information during development.

Do not send patient measurements or video to cloud AI services.

Document requirements for secure production deployment,
encryption, retention, consent and privacy.

## 27. TESTING AND VALIDATION

Test the actual integrated application.

Unit tests:
- Joint-angle mathematics.
- Tracking confidence.
- Signal processing.
- Repetition state transitions.
- Angular velocity calculations.
- Session calculations.

Backend tests:
- Authentication.
- Patient management.
- Authorization boundaries.
- Assessment creation.
- Rehabilitation plan creation.
- Session persistence.
- Analytics.
- Report generation.

End-to-end tests:
- Login.
- Register synthetic patient.
- Record assessment.
- Create rehabilitation plan.
- Assign exercise.
- Start session.
- Process synthetic movement sequence.
- Save actual results.
- View progress.
- Generate report.

Hardware tests:
- Webcam permissions.
- Camera disconnection.
- Tracking loss.
- Person leaving camera frame.
- Different lighting conditions.
- Different camera orientations.
- UI responsiveness.

Technical evaluation:
- Compare measured repetition counts with independently
  annotated reference counts.
- Compare estimated angles against suitable reference measurements.
- Measure angular estimation error.
- Measure repetition counting error.
- Measure frame rate and latency.
- Measure tracking availability.

Never fabricate results.

Clinical use requires appropriate professional evaluation,
privacy and regulatory review. Technical tests alone cannot
establish clinical safety or effectiveness.

## 28. IMPLEMENTATION ROADMAP

PHASE 0 — MULTI-REPOSITORY AUDIT
- Clone primary repository.
- Acquire reference repositories separately.
- Verify licenses.
- Inspect actual source functionality.
- Establish baseline.
- Create integration plan.

PHASE 1 — FOUNDATION AND SECURITY
- Run original PhysioBuddy.
- Fix critical bugs.
- Fix authorization problems.
- Improve database structure.
- Prepare original design system.
- Establish automated tests.

PHASE 2 — PHYSIOMOTION ENGINE
- Modern MediaPipe integration.
- Camera setup and confidence checks.
- Reusable angle functions.
- Exercise template registry.
- Signal processing.
- Accurate rep state machine.
- Velocity measurement.
- Three supported exercise templates.

PHASE 3 — CLINICAL WORKFLOWS
- Patient assessments.
- Configurable rehabilitation plans.
- Session persistence.
- Therapist review.
- Measurement history.

PHASE 4 — REPORTING AND INTERFACE
- Original dashboard.
- Progress analytics.
- PDF reports.
- Professional UI.
- Error and empty states.

PHASE 5 — VERIFICATION
- Unit tests.
- Integration tests.
- Security tests.
- End-to-end tests.
- Performance evaluation.
- Documentation.
- Startup scripts.
- Synthetic demonstration dataset.

DO NOT proceed to optional enhancements until the
complete core workflow passes its acceptance criteria.

## 29. FUTURE ENHANCEMENTS

Evaluate only after the core is stable:

- Therapist-configurable exercise builder.
- Therapist-approved reference-video exercise creation.
- Tamil and Malayalam localization.
- Voice and audio feedback.
- Additional rehabilitation movements.
- Advanced 3D movement visualization.
- Patient mobile portal.
- Secure remote rehabilitation.
- Multi-clinic support.
- Research-based movement quality classification.
- Desktop application packaging.

Do not spend initial development time on unrelated AI chatbots,
complicated multi-agent systems or unnecessary telehealth services.

## 30. REQUIRED PROJECT DOCUMENTATION

Maintain:

AGENTS.md
Permanent instructions and development constraints.

PRD.md
Product requirements.

ARCHITECTURE.md
System architecture and data flow.

ROADMAP.md
Development phases.

TASKS.md
Prioritized tasks.

PROJECT_STATE.md
Actual working status and next steps.

TESTING.md
Executed tests and actual results.

CHANGELOG.md
Implemented changes.

SECURITY.md
Security implementation and unresolved risks.

CLINICAL_VALIDATION.md
Intended use, limitations and validation requirements.

THIRD_PARTY_LICENSES.md
External software and asset licenses.

docs/REPOSITORY_COMPARISON.md
Comparison of source repositories.

docs/FEATURE_PROVENANCE.md
Origin and integration method of each reused feature.

docs/INTEGRATION_PLAN.md
Adopt, adapt, reimplement, defer and reject decisions.

docs/ORIGINAL_CONTRIBUTIONS.md
PhysioMotion-specific improvements over the upstream codebase.

## 31. ACCEPTANCE CRITERIA

The initial release is complete only when:

- Application starts locally using documented commands.
- Administrator and therapist authentication work.
- Patient registration works.
- Patient authorization boundaries are tested.
- Assessments can be recorded.
- Rehabilitation plans can be created.
- Three supported exercise templates work.
- Camera tracking functions with real input.
- Joint angles are genuinely estimated.
- Repetition counting passes deterministic tests.
- Low-confidence movement does not count incorrectly.
- Velocity uses actual timestamps.
- Exercise results persist in the database.
- Physiotherapists can review stored sessions.
- Analytics use actual stored records.
- PDF reporting works.
- Critical security defects are addressed.
- Upstream attribution and licenses are preserved.
- Known limitations are documented.

Do not represent this engineering release as clinically
validated or suitable for unsupervised medical use.

## 32. AUTONOMOUS DEVELOPMENT INSTRUCTIONS

Work methodically.

Before making changes:
- Inspect the existing project.
- Read repository documentation.
- Identify dependencies.
- Inspect the relevant feature implementation.
- Write a focused implementation plan.

During development:
- Preserve working modules.
- Implement in small, testable increments.
- Avoid unnecessary refactoring.
- Fix actual bugs.
- Do not introduce fake functionality.

After completing a task:
- Run relevant tests.
- Fix failures.
- Update PROJECT_STATE.md.
- Update TASKS.md.
- Update CHANGELOG.md.
- Record original contributions.
- Report manual verification requirements.
- Create a meaningful Git commit.

Use safe reversible changes.

Do not silently delete existing work.

Ask the developer only when a decision materially affects
functionality, security, licensing, costs or architecture.

The developer has limited availability, so provide concise
status summaries and clear verification instructions.

## 33. STARTING INSTRUCTION

Begin now.

First inspect the current workspace.

Acquire and inspect all six unique repositories.

Use PhysioBuddy as the primary foundation.

Investigate the strongest appropriate functionality from
PhysioBeat, RehabSense, PhysioAlign, Swasthya and PhysioPulse.

Create the repository comparison and integration plan.

Prioritize appropriately licensed, compatible, working code
over unnecessary independent redevelopment.

Establish a functioning PhysioBuddy baseline.

Then begin implementing PhysioMotion AI in phases.

Do not stop after producing planning documents.

Build a coherent, maintainable, tested product that makes
meaningful original improvements over its upstream foundation.

BEGIN DEVELOPMENT.