import { secondChecks, secondUnit, secondLimit } from "./movementMonitor";
import { checks, reviewLimit } from "./formCheck";
import Trends from "./Trends";
import { useState } from "react";
import { reasons } from "./tracking";
import { compare } from "./baseline";
import { templates } from "./motion";
import "./quality.css";

export function FormReview({events, plan}) {
  if (!events.some(e => Object.hasOwn(e,"formChange"))) return null;
  const limit = reviewLimit(plan);
  const dual = events.some(e=>Number.isFinite(e.extraChange));
  const measured = events.filter(e => Number.isFinite(e.formChange));
  const marked = events.flatMap((e,i) => e.formChange > limit ? [i+1] : []);
  return <div className="formReview">
    <h3>{checks[plan.exercise].label}</h3>
    <p>{marked.length ? "Review reps " + marked.join(", ") + " for changes over " + limit + "°."
      : measured.length ? "No sustained changes above " + limit + "° in measured reps."
        : "No complete view for this check."}</p>
    <p>Measured in {measured.length}/{events.length} reps.
      {measured.length > 0 && " Largest sustained change " + Math.max(...measured.map(e => e.formChange)).toFixed(1) + "°."}</p>
    {dual && <p>{secondChecks[plan.exercise].label} · Largest sustained change {Math.max(...events.map(e=>e.extraChange)).toFixed(1)}{secondUnit(plan)} · Limit {secondLimit(plan)}{secondUnit(plan)}</p>}
    <details>
      <summary>Form by repetition</summary>
      <ol>
        {events.map((event,i) => <li key={i}>
          Rep {i+1} · {Number.isFinite(event.formChange)
            ? event.formChange.toFixed(1) + "°" + (event.formChange > limit ? " · Review" : "")
            : "Unassessed"}
          {dual && <> · {secondChecks[plan.exercise].label} {event.extraChange.toFixed(1)}{secondUnit(plan)}</>}
        </li>)}
      </ol>
    </details>
    <p className="explain">These measurements use one camera view. Review unexpected changes with your therapist.</p>
  </div>;
}

export function PostureSummary({tracking,plan}) {
  const stats = tracking?.posture;
  if (!stats) return null;
  if (stats.extra != null) return <p>Excluded attempts · {checks[plan.exercise].label} {stats.form} · {secondChecks[plan.exercise].label} {stats.extra} · Both {stats.both} · Movement unclear {stats.movement} · Torso limit {stats.torso} · Unverified posture {stats.unseen}</p>;
  return <p>Excluded attempts · Form change {stats.form} · Torso change {stats.torso} · Unverified posture {stats.unseen}</p>;
}

export function Quality({ tracking, events, plan }) {
  if (!tracking) return null;
  const excluded = Object.entries(tracking.excluded).sort(
    (a, b) => b[1] - a[1],
  );
  const rejected = excluded.reduce((sum, [, n]) => sum + n, 0);
  const observed = events.filter((e) => Number.isFinite(e.trunk));
  const flagged = events.flatMap((r, i) =>
    r.trunk != null && plan.trunkLimit && r.trunk > plan.trunkLimit
      ? [i + 1]
      : [],
  );
  return (
    <div className="quality">
      <h3>Tracking record</h3>
      <PostureSummary plan={plan} tracking={tracking} />
      <p>
        {tracking.frames - rejected} of {tracking.frames} frames accepted ·{" "}
        {tracking.interruptions} interruptions
      </p>
      {excluded.length > 0 && (
        <details>
          <summary>Why {rejected} frames were excluded</summary>
          <ul>
            {excluded.map(([key, n]) => (
              <li key={key}>
                {reasons[key]} <strong>{n}</strong>
              </li>
            ))}
          </ul>
        </details>
      )}
      <FormReview events={events} plan={plan} />
      {events.length > 0 && (
        <>
          <h3>Torso movement</h3>
          <p>
            {observed.length ? (
              <>
                Largest change{" "}
                {Math.max(...observed.map((r) => r.trunk)).toFixed(1)}° ·
                Measured in {observed.length}/{events.length} reps
              </>
            ) : (
              "No complete torso track for these reps."
            )}
          </p>
          {plan.trunkLimit && observed.length > 0 && (
            <p>
              {flagged.length
                ? "Above " + plan.trunkLimit + "° in reps " + flagged.join(", ")
                : "No measured rep exceeded " + plan.trunkLimit + "°."}
            </p>
          )}
          <p className="explain">
            Estimated from the shoulder and hip relative to the start of each
            rep. Camera tilt and body rotation can affect this reading.
          </p>
        </>
      )}
    </div>
  );
}

function reading(n, unit, delta = false) {
  return n == null
    ? "—"
    : (delta && n >= 0.05 ? "+" : "") +
        (Math.abs(n) < 0.05 ? 0 : n).toFixed(1) +
        unit;
}
export function PersonalBaseline({ sessions, plans, reviews }) {
  const [id, select] = useState(null);
  const [measure, change] = useState("range");
  const options = sessions
    .filter((s) => s.data.events.length)
    .sort((a, b) => Date.parse(b.data.started) - Date.parse(a.data.started));
  const candidate = options.find((s) => s.id === id) || options[0];
  if (!candidate) return null;
  const { prior, rows } = compare(candidate, sessions, reviews);
  const planOf = (s) => plans.find((p) => p.id === s.parent_id).data;
  return (
    <div className="baseline">
      <h3>Personal baseline</h3>
      <label>
        Session to compare
        <select value={candidate.id} onChange={(e) => select(+e.target.value)}>
          {options.map((s) => (
            <option key={s.id} value={s.id}>
              #{s.id} · {new Date(s.data.started).toLocaleDateString()} ·{" "}
              {templates[planOf(s).exercise].name} · {planOf(s).side} · v
              {planOf(s).version}
            </option>
          ))}
        </select>
      </label>
      <p className="referencePlan">
        {planOf(candidate).name} · {planOf(candidate).side} · Version{" "}
        {planOf(candidate).version} · {candidate.data.events.length} complete
        reps
      </p>
      <Trends
        movement={
          templates[planOf(candidate).exercise].name +
          " · " +
          planOf(candidate).side
        }
        {...{ candidate, sessions, reviews, select, measure, change }}
      />
      {prior.length ? (
        <p>
          Compared with {prior.length} earlier approved{" "}
          {prior.length === 1 ? "session" : "sessions"} in this date range. Each
          session contributes its median rep value. Change is current minus
          baseline.
        </p>
      ) : (
        <p>
          Current values are medians. A baseline needs an earlier approved
          session in this date range with the same plan version and tracking
          algorithm.
        </p>
      )}
      <table aria-label="Median values for completed repetitions">
        <thead>
          <tr>
            <th scope="col">Measure</th>
            <th scope="col">Current</th>
            {prior.length > 0 && (
              <>
                <th scope="col">Baseline</th>
                <th scope="col">Change</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.key}
              className={r.key === measure ? "charted" : undefined}
            >
              <th scope="row">{r.label}</th>
              <td>{reading(r.current, r.unit)}</td>
              {prior.length > 0 && (
                <>
                  <td>{reading(r.reference, r.unit)}</td>
                  <td>{reading(r.delta, r.unit, true)}</td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="explain">
        A dash means no measurement was available.{" "}
        {prior.length > 0 && "Change uses unrounded values."}
        {prior.length > 0 && (
          <>
            {" "}
            Torso data available in {
              rows.find((r) => r.key === "trunk").count
            }{" "}
            of {prior.length} reference sessions.
          </>
        )}
      </p>
      {prior.length > 0 && (
        <details>
          <summary>Reference sessions</summary>
          {prior.map((s) => (
            <p key={s.id}>
              #{s.id} · {new Date(s.data.started).toLocaleString()} ·{" "}
              {s.data.events.length} reps · {s.data.lost.toFixed(1)} s tracking
              lost
            </p>
          ))}
        </details>
      )}
    </div>
  );
}
