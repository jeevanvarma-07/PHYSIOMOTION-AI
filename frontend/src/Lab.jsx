import { FollowUp } from "./Weekly.jsx";
import { Schedule } from "./Schedule";
import { useState } from "react";
import {
  ArrowUpRight,
  ScanLine,
  Search,
  Plus,
  ChevronRight,
  ClipboardList,
  ChartNoAxesColumn,
} from "lucide-react";
import { templates } from "./motion";
import { Study, Timing } from "./Movement";

function Roster({ patients, selected, pick, register, text, filter, total, sort, setSort }) {
  const matches = patients;
  return (
    <div className="roster">
      <div className="rosterHead">
        <h2>Patients</h2>
        <span>
          {text ? matches.length + " / " : ""}
          {total}
        </span>
      </div>
      <label className="finder">
        <Search size={16} />
        <input
          type="search"
          aria-label="Find patient"
          placeholder="Name, ID or area"
          value={text}
          onChange={(e) => filter(e.target.value)}
        />
      </label>
      <label className="rosterSort">Sort patients
        <select aria-label="Sort patients" value={sort} onChange={e => setSort(e.target.value)}>
          <option value="name">Name A–Z</option>
          <option value="recent">Recently added</option>
          <option value="area">Body area</option>
        </select>
      </label>
      <div className="people">
        {matches.map((p) => (
          <button
            key={p.id}
            onClick={() => pick(p.id)}
            aria-pressed={selected?.id === p.id}
          >
            <span className="initials">
              {p.name
                .split(/\s+/)
                .slice(0, 2)
                .map((n) => n[0])
                .join("")
                .toUpperCase()}
            </span>
            <span>
              {p.name}
              <small>
                #{p.id} · {p.area || "Area unspecified"}
              </small>
            </span>
            <ChevronRight />
          </button>
        ))}
        {!matches.length && (
          <p>{text ? "No matching patients." : "No active patients yet."}</p>
        )}
      </div>
      <button className="add" onClick={register}>
        <Plus />
        Register patient
      </button>
    </div>
  );
}
function SessionTrace({ sessions, plans, profile, id }) {
  const [focus, setFocus] = useState(null);
  const entry = sessions.find((e) => e.id === focus) || sessions[0];
  const plan = plans.find((e) => e.id === entry?.parent_id)?.data;
  return (
    <div className="trace">
      <div className="traceTop">
        <h2>Rep timeline</h2>
        {entry && (
          <select
            value={entry.id}
            onChange={(e) => setFocus(+e.target.value)}
            aria-label="Recorded session"
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                #{s.id} ·{" "}
                {new Date(s.data.started || s.created).toLocaleString()}
              </option>
            ))}
          </select>
        )}
      </div>
      {entry ? (
        <>
          <div className="traceInfo">
            <span>
              {templates[plan.exercise].name} · {plan.side} · Plan v
              {plan.version}
            </span>
            <span>
              {entry.data.events.length}/{plan.sets * plan.reps} reps ·{" "}
              {entry.data.partial} incomplete · {entry.data.lost.toFixed(1)} s
              tracking lost
            </span>
          </div>
          {entry.data.events.length ? (
            <Timing
              key={entry.id}
              events={entry.data.events}
              timeline
              seconds={entry.data.seconds}
            />
          ) : (
            <p>No full repetitions recorded in this session.</p>
          )}
          <button className="quiet" onClick={() => profile(id, "History")}>
            Review sessions <ArrowUpRight />
          </button>
        </>
      ) : (
        <div className="noTrace">
          <ChartNoAxesColumn />
          <p>No sessions saved for this selection.</p>
          <button className="quiet" onClick={() => profile(id, "History")}>
            All sessions <ArrowUpRight />
          </button>
        </div>
      )}
    </div>
  );
}
export default function Lab({
  syncLabel, connected,
  patients,
  plans,
  active,
  sessions,
  pending,
  profile,
  register,
  launch,
  go,
  clinic,
  entries,
}) {
  const reports = pending.filter(e => e.data.source === "Patient portal");
  const [chosen, pick] = useState(null);
  const [planId, selectPlan] = useState(null);
  const roster = patients.filter((p) => !p.archived);
  const [text, filter] = useState("");
  const [sort, setSort] = useState("name");
  const matches = roster.filter((p) =>
    [p.name, p.id, p.area]
      .join(" ")
      .toLowerCase()
      .includes(text.trim().toLowerCase()),
  ).sort((a, b) => {
    if (sort === "recent") return Date.parse(b.created || 0) - Date.parse(a.created || 0) || a.id - b.id;
    if (sort === "area") return (a.area || "").localeCompare(b.area || "") || a.name.localeCompare(b.name);
    return a.name.localeCompare(b.name) || a.id - b.id;
  });
  const selected = chosen ?? roster[0]?.id;
  const patient = matches.find((p) => p.id === selected);
  const searching = roster.length > 0 && !patient;

  const options = active.filter((e) => e.patient_id === patient?.id);
  const plan = options.find((e) => e.id === planId) || options[0];
  const d = plan?.data;
  const [example, chooseExample] = useState("knee");
  const template = templates[d?.exercise || example];
  const reason =
    patient?.consent !== "Granted"
      ? "Confirm consent in the patient profile."
      : d?.start > new Date().toLocaleDateString("sv-SE")
        ? "Plan begins " + d.start
        : null;
  return (
    <div className="lab">
      <Roster
        patients={matches}
        total={roster.length}
        text={text}
        filter={filter}
        selected={patient}
        pick={pick}
        register={register}
        sort={sort}
        setSort={setSort}
      />
      <div className="bench">
        <div className="labMeta">
          <span>{clinic} / Motion Lab</span>
          <span aria-live="polite">{syncLabel}</span>
        </div>
        <FollowUp patients={patients} active={active} sessions={sessions} profile={profile} />
        {connected && (
          <details className="clinicLog inbox" open={reports.length > 0}>
            <summary aria-live="polite">Home reports awaiting review · {reports.length}</summary>
            {reports.length === 0 && <p>New reports appear here after a patient saves a session.</p>}
            {reports.map(e => {
              const p = patients.find(row => row.id === e.patient_id);
              const plan = plans.find(row => row.id === e.parent_id)?.data;
              return <button className="row" key={e.id} onClick={() => profile(p.id, "History")}>
                <strong>{p.name}</strong>
                <span>{templates[plan?.exercise]?.name} · {e.data.events.length} reps</span>
                <span>{new Date(e.created).toLocaleString()}</span><ChevronRight />
              </button>;
            })}
          </details>
        )}
        {patient ? (
          <div className="patientHeading">
            <div>
              <h1>{patient.name}</h1>
              <span>
                #{patient.id} · {patient.area} · Consent{" "}
                {patient.consent.toLowerCase()}
              </span>
            </div>
            <button className="quiet" onClick={() => profile(patient.id)}>
              Patient profile <ArrowUpRight />
            </button>
          </div>
        ) : (
          <h1>Motion Lab</h1>
        )}
        {searching ? (
          <div className="selectionHint">
            <h2>
              {matches.length ? "Select a patient" : "No matching patients"}
            </h2>
            <p>
              Choose a name in the patient list or clear the search to return to
              your previous selection.
            </p>
            <button onClick={() => filter("")}>Clear search</button>
          </div>
        ) : (
          <div className="station">
            <div className="movementView">
              <div className="viewHead">
                <span>
                  <ScanLine />
                  {d ? "Movement guide" : "Library example"}
                </span>
                <span>{template.view} view</span>
              </div>
              <Study exercise={d?.exercise || example} />
              <div className="viewFoot">
                {template.labels} <span>Offline video</span>
              </div>
            </div>
            <div className="controls">
              {d ? (
                <>
                  <small>Active plan · v{d.version}</small>
                  {options.length > 1 ? (
                    <select
                      aria-label="Active plan"
                      value={plan.id}
                      onChange={(e) => selectPlan(+e.target.value)}
                    >
                      {options.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.data.name} · {templates[e.data.exercise].name} ·{" "}
                          {e.data.side}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="planName">{d.name}</p>
                  )}
                  {d.total > 1 && (
                    <small>
                      Exercise {d.position} of {d.total}
                    </small>
                  )}
                  <Schedule plan={d} />
                  <h2>{template.name}</h2>
                  <dl>
                    <div>
                      <dt>Body side</dt>
                      <dd>{d.side}</dd>
                    </div>
                    <div>
                      <dt>Start → target</dt>
                      <dd>
                        {d.origin}° → {d.target}°
                      </dd>
                    </div>
                    <div>
                      <dt>Sets × reps</dt>
                      <dd>
                        {d.sets} × {d.reps}
                      </dd>
                    </div>
                    <div>
                      <dt>Hold</dt>
                      <dd>{d.hold || 0} s</dd>
                    </div>
                    {d.speed && (
                      <div>
                        <dt>Speed ceiling</dt>
                        <dd>{d.speed} °/s</dd>
                      </div>
                    )}
                  </dl>
                  {reason ? (
                    <p>{reason}</p>
                  ) : (
                    <button className="begin" onClick={() => launch(plan)}>
                      <ScanLine />
                      Start session
                    </button>
                  )}
                  <button
                    className="quiet"
                    onClick={() => profile(patient.id, "Plans")}
                  >
                    Manage plans <ArrowUpRight />
                  </button>
                </>
              ) : (
                <>
                  <label>Browse movements
                    <select value={example} onChange={e => chooseExample(e.target.value)}>
                      {Object.entries(templates).map(([key,t]) =>
                        <option value={key} key={key}>{t.name}</option>)}
                    </select>
                  </label>
                  <p>{template.cue}</p>
                  <p>
                    {patient
                      ? "This patient has no active plan. Check the assessment and set individual targets before starting."
                      : "Register a patient and create a plan to start a supervised exercise session."}
                  </p>
                  {patient ? (
                    <button onClick={() => profile(patient.id, "Plans")}>
                      <ClipboardList />
                      Open plans
                    </button>
                  ) : (
                    <button onClick={() => go("Exercise library")}>
                      Explore exercises <ArrowUpRight />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}
        {patient && (
          <SessionTrace
            key={patient.id + "-" + plan?.id}
            sessions={sessions.filter(
              (e) =>
                e.patient_id === patient.id &&
                (!plan || e.parent_id === plan.id),
            )}
            plans={plans}
            profile={profile}
            id={patient.id}
          />
        )}
        <details className="clinicLog">
          <summary>Clinic overview</summary>
          <p>
            {patients.length} registered patients · {active.length} active plans
            · {sessions.filter((s) => s.data.completed).length} completed
            sessions · {pending.length} awaiting review
          </p>
          <h3>Plan reviews</h3>
          {active.length ? (
            active
              .slice()
              .sort((a, b) => a.data.review.localeCompare(b.data.review))
              .map((e) => (
                <button
                  className="row"
                  key={e.id}
                  onClick={() => profile(e.patient_id, "Plans")}
                >
                  {e.data.review} ·{" "}
                  {patients.find((p) => p.id === e.patient_id).name} ·{" "}
                  {e.data.name}
                  <ChevronRight />
                </button>
              ))
          ) : (
            <p>No active plans.</p>
          )}
          <h3>Recent activity</h3>
          {entries.slice(0, 8).map((e) => (
            <button
              className="row"
              key={e.id}
              onClick={() =>
                profile(
                  e.patient_id,
                  {
                    assessment: "Assessments",
                    plan: "Plans",
                    session: "History",
                    review: "History",
                  }[e.kind],
                )
              }
            >
              {patients.find((p) => p.id === e.patient_id).name} · {e.kind} ·{" "}
              {new Date(e.created).toLocaleDateString()}
              <ChevronRight />
            </button>
          ))}
        </details>
      </div>
    </div>
  );
}
