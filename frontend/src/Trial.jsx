import { useState } from "react";
import { byExercise } from "./exerciseValidation";
import Camera from "./Camera";
import { templates } from "./motion";
import { compareTrial, scoreTrials, validTrial } from "./trialStats";
import "./trial.css";

export default function Trial({ back, rows, add, download }) {
  const [plan, configure] = useState(null);
  const [last, remember] = useState(null);
  const [pending, stop] = useState(null);
  const [error, warn] = useState("");
  const score = scoreTrials(rows);
  const latest = rows.at(-1);
  function cancel() {
    configure(null);
    stop(null);
    warn("");
  }
  if (pending)
    return (
      <section className="trial">
        <small>Camera stopped · Count hidden</small>
        <h2>Record the observer’s count</h2>
        <p>
          Enter the full cycles that met the agreed posture check, including any the camera may have missed. Use zero
          for a no-movement test.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            try {
              add(
                compareTrial(
                  pending,
                  e.currentTarget.elements.observed.valueAsNumber,
                  e.currentTarget.elements.reference.value==="" ? null : e.currentTarget.elements.reference.valueAsNumber,
                ),
              );
              cancel();
            } catch (ex) {
              warn(ex.message);
            }
          }}
        >
          <label>
            Observer count
            <input type="number" min="0" step="1" required name="observed" />
          </label>
          <label>
            Independent start angle (°), optional
            <input type="number" name="reference" min="0" max="180" step="0.1" />
          </label>
          <p>Use only a separate measurement of the same three-point angle at the initial hold. Leave blank if unavailable. Do not enter the assigned target.</p>
          {error && <p role="alert">{error}</p>}
          <button>Reveal comparison</button>
          <button className="light" type="button" onClick={cancel}>
            Discard trial
          </button>
        </form>
      </section>
    );
  if (plan)
    return <Camera trial entry={{ data: plan }} close={cancel} save={stop} />;
  return (
    <div className="trial">
      <button className="light" onClick={back}>
        Back to synthetic tests
      </button>
      <section>
        <small>Webcam · Technical evaluation</small>
        <h2>Blind rep count</h2>
        <p>
          One consenting volunteer in view. The supervising observer stays
          outside the frame and counts full cycles that meet the posture check shown before Start. Select Stop trial to enter
          the count. For a starting-angle comparison, record a separate measurement during the initial hold before pressing Start.
        </p>
        <p>
          No video or patient records are saved. Download results before leaving
          Benchmark.
        </p>
        {score && (
          <div className="trialReport" aria-live="polite">
            <h3>
              Latest trial · {templates[latest.exercise].name} · {latest.side}
            </h3>
            <div className="trialNumbers">
              <span>
                Observer <b>{latest.observed}</b>
              </span>
              <span>
                App <b>{latest.detected}</b>
              </span>
              <span>
                App minus observer{" "}
                <b>
                  {latest.error > 0 ? "+" : ""}
                  {latest.error}
                </b>
              </span>
            </div>
            <p>
              {latest.accepted} of {latest.frames} frames accepted ·{" "}
              {latest.interruptions} tracking interruptions ·{" "}
              {latest.processedFPS.toFixed(1)} processed fps ·{" "}
              {latest.medianMs.toFixed(1)} ms median inference
            </p>
            <p>Initial camera angle · {latest.cameraStart}° · {latest.startError===null
              ? "No independent angle reference"
              : "Absolute difference "+Math.abs(latest.startError).toFixed(1)+"°"}</p>
            {latest.posture && <p>Excluded attempts · Form {latest.posture.form + (latest.posture.extra??0) + (latest.posture.both??0)} · Movement unclear {latest.posture.movement??0} · Torso {latest.posture.torso} · Unverified {latest.posture.unseen}</p>}
            <h3>All trials</h3>
            <p>
              {score.exact} of {score.trials} counts match ·{" "}
              {score.countMAE.toFixed(2)} reps mean absolute error ·{" "}
              {(100 * score.coverage).toFixed(1)}% frames accepted
            </p>
            <p>
              Count agreement can hide timing errors. These trials do not
              validate joint angles.
            </p>
            <button
              onClick={() =>
                download(
                  {
                    protocol:
                      "Webcam · observer count entered before reveal · no independent verification of input source",
                    summary: score,
                    byExercise: byExercise(rows),
                    trials: rows,
                  },
                  "physiomotion-webcam.json",
                )
              }
            >
              Download trial results
            </button>
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = e.currentTarget.elements;
            const trial = {
              exercise: f.movement.value,
              side: f.side.value,
              origin: f.origin.valueAsNumber,
              target: f.target.valueAsNumber,
            };
            if (!validTrial(trial)) {
              warn(
                `Use a target at least 5° ${templates[trial.exercise].sign > 0 ? "above" : "below"} the start angle.`,
              );
              return;
            }
            remember(trial);
            configure({ ...trial, hold: 0, sets: 1, reps: Infinity });
            warn("");
          }}
        >
          <h3>{score ? "Next trial" : "Trial settings"}</h3>
          <div className="fields">
            <label>
              Trial movement
              <select name="movement" defaultValue={last?.exercise}>
                {Object.entries(templates).map(([key, t]) => (
                  <option value={key} key={key}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Test side
              <select name="side" defaultValue={last?.side}>
                <option>Left</option>
                <option>Right</option>
              </select>
            </label>
            <label>
              Start angle (°)
              <input
                name="origin"
                type="number"
                min="0"
                max="180"
                required
                defaultValue={last?.origin}
              />
            </label>
            <label>
              Target angle (°)
              <input
                name="target"
                type="number"
                min="0"
                max="180"
                required
                defaultValue={last?.target}
              />
            </label>
          </div>
          <p>
            Use the observer’s settings for the angle at the middle joint.
          </p>
          {error && <p role="alert">{error}</p>}
          <button>Set up trial</button>
        </form>
      </section>
    </div>
  );
}
