# What does PhysioMotion AI add?

## Short answer for a project review

A physiotherapist can ask which repetitions met the target that was actually assigned that day. PhysioMotion uses a clinic computer and ordinary camera to estimate movement, counts a repetition only after a return, and saves timing and tracking information with that version of the plan. The therapist can inspect individual repetitions without keeping a patient video.

## Demonstrate the difference

1. Open a synthetic plan and show the selected side, angle convention, thresholds, repetition count and hold.
2. In a supervised technical trial, compare a full cycle with a partial one. Interrupt tracking partway through a cycle and confirm that no completed rep is added for it.
3. Save the session. In History, select a repetition to see time moving toward the target, time at the target and time returning. Show the estimated angle range and peak speed alongside session tracking loss. Missing tracking creates uncertainty, not evidence of poor effort.
4. Revise the plan and return to the earlier result. The historical session still links to the original thresholds. Show the clinical review separately from automated estimates.

## Existing products and scope

[PhysiApp](https://www.physitrack.com/physiapp-patient-experience) already covers assigned home programmes, guidance, adherence and discomfort. [Hinge Health](https://www.hingehealth.com/gb/en/product/precision-motion-technology/) already describes computer vision tracking, live feedback and care team adjustment. These examples establish overlap. They do not establish exclusivity or superiority.

PhysioMotion builds on PhysioBuddy and a pretrained MediaPipe model. The project contribution is the local workflow and independently implemented measurement logic, including interruption handling, traceable plan versions and reviewable phase timing. No paid inference service is required. This version supports three exercises under supervision on the clinic computer. It lacks home login, and clinical accuracy has not been established.

## Research question

How closely do counted reps and phase timings agree with independent annotations under good visibility and deliberately interrupted tracking? Compare missed and extra reps, timing error, availability and clinician review time. Freeze thresholds before testing, separate development and evaluation sequences and report failures by exercise and view. This is a proposed evaluation.
