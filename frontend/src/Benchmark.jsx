import { exerciseChecks, byExercise } from "./exerciseValidation";
import Trial from "./Trial";
import { useState, useEffect, useRef } from "react";
import { Download, Play } from "lucide-react";
import { benchmark, scenarios, summarize } from "./evaluation";
import { testEmptyScenes } from "./emptyScenes";
import { templates } from "./motion";
import "./benchmark.css";

const explain = {
  normal: "Both simulated cycles reach the target and return to the start.",
  partial:
    "The first cycle turns back early. Only the second reaches the target.",
  jump: "The landmarks jump across the target and back. No movement occurred, but a simple counter records a rep.",
  short:
    "Two joints almost overlap for one frame. The first rep can no longer be measured reliably.",
  hidden:
    "The first rep loses a required joint at the target. Only the second rep stays visible.",
  absent:
    "The pose disappears during the first rep. Only the second rep stays visible.",
  crowd:
    "A second pose appears during the first rep. The counter waits for a single stable subject.",
  outside:
    "A joint leaves the frame during the first rep. The next cycle remains visible.",
  gap: "A half-second delay breaks the first cycle. The counter restarts after tracking recovers.",
  jitter:
    "The projected angle oscillates by up to 3° around its reference. Both reps remain observable.",
};
const names = [
  "Target crossings",
  "Rep counter alone",
  "Counter with tracking gate",
];
function download(data, filename = "physiomotion-benchmark.json") {
  if (window.PhoneReports) {
    window.PhoneReports.json(
      JSON.stringify(data, null, 2),
      filename === "physiomotion-webcam.json",
    );
    return;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export default function Benchmark() {
  const [trial, showTrial] = useState(false);
  const [rowsLive, record] = useState([]);
  const [suite] = useState(benchmark);
  const [checks] = useState(exerciseChecks);
  const comparisons=byExercise(rowsLive);
  const [scenario, choose] = useState("");
  const [movement, pick] = useState("");
  const [result, setResult] = useState(null);
  const [progress, setProgress] = useState(null);
  const [error, warn] = useState(false);
  const current = useRef(null);
  useEffect(() => () => current.current?.abort(), []);
  const rows = suite.rows.filter(
    (r) =>
      (!scenario || r.scenario === scenario) &&
      (!movement || r.exercise === movement),
  );
  const s = summarize(rows);
  async function run() {
    const controller = new AbortController();
    current.current = controller;
    warn(false);
    setProgress(0);
    setResult(null);
    try {
      const report = await testEmptyScenes(controller.signal, setProgress);
      if (!controller.signal.aborted) setResult(report);
    } catch {
      if (!controller.signal.aborted) warn(true);
    } finally {
      if (!controller.signal.aborted) setProgress(null);
    }
  }
  if (trial)
    return (
      <Trial
        back={() => showTrial(false)}
        rows={rowsLive}
        add={(row) => record([...rowsLive, row])}
        download={download}
      />
    );
  return (
    <div className="bench">
      <div className="printHeading">
        PhysioMotion AI · Engineering benchmark
        <br />
        <small>
          {templates[movement]?.name || "All movements"} ·{" "}
          {scenarios[scenario] || "All conditions"} ·{" "}
          {new Date().toLocaleDateString("en-GB")}
        </small>
      </div>
      <div className="benchHead">
        <div>
          <small>Engineering evaluation · Synthetic inputs</small>
          <h2>When should a rep count?</h2>
          <p>
            These generated landmarks test movement cycles only. Live sessions also check posture.
            Accuracy on people remains unverified.
          </p>
        </div>
        <button
          className="light"
          disabled={progress !== null}
          onClick={() =>
            download({
              ...suite,
              syntheticExerciseChecks:checks,
              observerComparisons:comparisons,
              emptyScenes: result,
              exported: new Date().toISOString(),
            })
          }
        >
          <Download size={17} /> Export full report
        </button>
      </div>
      <button disabled={progress !== null} onClick={() => showTrial(true)}>
        Webcam trial
      </button>
      <details className="exerciseAudit">
        <summary>Exercise validation · {checks.length} movements</summary>
        <p>Each exercise has 12 generated checks for complete cycles, short attempts and occlusion on both sides in portrait and landscape. These bypass the pose model.</p>
        <p>Observer results come from this visit to Benchmark. Count error is the mean absolute difference in reps. Angle error covers only independently measured starting holds.</p>
        {checks.map(({exercise,passed,cases},i)=>{
          const result=comparisons[i];
          return <div className="exerciseAuditRow" key={exercise}>
            <div><strong>{templates[exercise].name}</strong><br/>
              {templates[exercise].view} view · {templates[exercise].labels}</div>
            <div>Generated · {passed}/{cases} passed<br/>
              {result.counts ? <>Observer trials · Left {result.left?.trials ?? 0} / Right {result.right?.trials ?? 0}<br/>
                Count error {result.counts.countMAE.toFixed(2)} reps · {Math.round(100*result.counts.coverage)}% frames accepted<br/>
                {result.references ? "Start error "+result.startMAE.toFixed(1)+"° across "+result.references+" references" : "No angle references"}</> :
                "Observer trials pending"}</div>
          </div>;
        })}
      </details>
      <div className="benchGrid">
        <div>
          <div className="benchFilters">
            <label>
              Movement
              <select value={movement} onChange={(e) => pick(e.target.value)}>
                <option value="">All movements</option>
                {Object.entries(templates).map(([k, t]) => (
                  <option key={k} value={k}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Test condition
              <select value={scenario} onChange={(e) => choose(e.target.value)}>
                <option value="">All conditions</option>
                {Object.entries(scenarios).map(([k, t]) => (
                  <option key={k} value={k}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {(scenario || movement) && (
            <button
              className="light benchReset"
              onClick={() => {
                choose("");
                pick("");
              }}
            >
              Clear filters
            </button>
          )}
          <div className="benchPlot">
            <h3>Exact count matches</h3>
            <p>Both sides · Landscape and portrait · {s.cases} sequences</p>
            {[2, 1, 0].map((i) => {
              const m = s.methods[i];
              return (
                <div className="benchMethod" key={m.method}>
                  <div>
                    {names[i]}
                    <b>
                      {m.exact} / {s.cases}
                    </b>
                  </div>
                  <svg width="100%" height="12" aria-hidden="true">
                    <rect width="100%" height="12" fill="#35515a" />
                    <rect
                      width={(100 * m.exact) / s.cases + "%"}
                      height="12"
                      fill={i === 2 ? "#8ae5ca" : "#afc5cb"}
                    />
                  </svg>
                  <span>
                    {m.over} extra · {m.under} missed · {m.countMAE.toFixed(2)}{" "}
                    reps off on average
                  </span>
                </div>
              );
            })}
          </div>
          <div className="benchNotes" aria-live="polite">
            <h3>{scenarios[scenario] || "What the camera can miss"}</h3>
            <p>
              {explain[scenario] ||
                "Only full cycles that remain observable count toward the reference."}
            </p>
            <p>
              Of <b>{s.performed}</b> simulated complete reps,{" "}
              <b>{s.observable}</b> stayed observable. The guarded counter
              recorded <b>{s.counted}</b>.
            </p>
            <p>
              {s.accepted.toLocaleString()} of {s.frames.toLocaleString()}{" "}
              frames accepted ({((s.accepted / s.frames) * 100).toFixed(1)}%).
              Mean absolute angle error on accepted frames was{" "}
              {s.angleMAE.toFixed(2)}° against generated angles.
            </p>
          </div>
        </div>
        <div className="benchModel">
          <small>On this device</small>
          <h3>Empty scene test</h3>
          <p>
            Run the local pose model on 30 generated frames with no people. No
            camera permission needed.
          </p>
          <button onClick={run} disabled={progress !== null}>
            <Play size={16} />
            {progress !== null
              ? "Testing " + progress + " / 30"
              : result
                ? "Run again"
                : "Run model test"}
          </button>
          {error && (
            <p role="alert">
              Test failed. Check the local pose model and WASM files, then
              retry.
            </p>
          )}
          {result && (
            <dl aria-live="polite">
              <div>
                <dt>Frames with false detections</dt>
                <dd>{result.falseFrames} / 30</dd>
              </div>
              <div>
                <dt>Median inference</dt>
                <dd>{result.medianMs.toFixed(1)} ms</dd>
              </div>
              <div>
                <dt>95th percentile</dt>
                <dd>{result.p95Ms.toFixed(1)} ms</dd>
              </div>
            </dl>
          )}
          <p>
            640 × 480 · Five warm-up frames excluded. Processing time depends on
            your device.
          </p>
          {result && (
            <button
              className="light"
              onClick={() =>
                window.PhoneReports
                  ? window.PhoneReports.print()
                  : window.print()
              }
            >
              Print results
            </button>
          )}
          <hr />
          <h3>Evidence limits</h3>
          <p>
            Movement replays start with generated landmarks and bypass pose
            detection. The empty scene test runs the model. Neither test
            measures accuracy on people.
          </p>
        </div>
      </div>
      <details>
        <summary>Inspect {rows.length} replay results</summary>
        <div className="benchRows">
          <table>
            <thead>
              <tr>
                {[
                  "Condition",
                  "Movement",
                  "Size",
                  "Expected",
                  "Crossings",
                  "Counter",
                  "Guarded",
                  "Accepted",
                ].map((t) => (
                  <th key={t}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td>{scenarios[r.scenario]}</td>
                  <td>
                    {r.exercise} · {r.side}
                  </td>
                  <td>
                    {r.width}×{r.height}
                  </td>
                  <td>{r.expected}</td>
                  <td>{r.threshold}</td>
                  <td>{r.previous}</td>
                  <td>{r.current}</td>
                  <td>
                    {r.accepted}/{r.stats.frames}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
