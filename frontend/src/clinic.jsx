import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  LayoutDashboard,
  Users,
  LogOut,
  ArrowRight,
  ScanLine,
  BookOpen,
  Plus,
  ShieldCheck,
  FileDown,
  History,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./clinic.css";
import Camera from "./Camera";
import { templates } from "./motion";

const fields = {
  login: { username: "Username", password: "Password" },
  patient: {
    name: "Full name",
    dob: "Date of birth",
    area: "Affected area",
    consent: ["Pending", "Granted", "Withdrawn"],
    history: "History",
    condition: "Condition",
    goals: "Goals",
    notes: "Notes",
  },
  assessment: {
    area: "Body region",
    discomfort: "Reported discomfort",
    angle: "Clinician ROM (°)",
    mobility: "Mobility",
    function: "Functional observations",
    strength: "Strength",
    restrictions: "Restrictions",
    notes: "Notes",
  },
  plan: {
    name: "Plan name",
    goals: "Goals",
    start: "Start date",
    review: "Review date",
    status: ["Draft", "Active", "Paused", "Completed", "Archived"],
    exercise: Object.keys(templates),
    side: ["Left", "Right"],
    origin: "Start boundary (°)",
    target: "Target boundary (°)",
    reps: "Reps per set",
    sets: "Sets",
    hold: "Minimum hold (s)",
    speed: "Speed ceiling (°/s)",
    instructions: "Instructions",
    restrictions: "Restrictions",
  },
  review: {
    outcome: ["Reviewed", "Approved", "Needs follow-up"],
    notes: "Therapist notes",
  },
};
const date = (e) => new Date(e.created).toLocaleDateString();
const title = (s) => s[0].toUpperCase() + s.slice(1);
function Form({ kind, initial = {}, submit, cancel }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(Object.fromEntries(new FormData(e.target)));
      }}
    >
      <div className="fields">
        {Object.entries(fields[kind]).map(([k, v]) => {
          const type =
            k === "password"
              ? "password"
              : ["dob", "start", "review"].includes(k)
                ? "date"
                : [
                      "angle",
                      "reps",
                      "sets",
                      "origin",
                      "target",
                      "hold",
                      "speed",
                    ].includes(k)
                  ? "number"
                  : "text";
          const required =
            [
              "username",
              "password",
              "area",
              "name",
              "dob",
              "start",
              "review",
              "origin",
              "target",
              "sets",
              "reps",
            ].includes(k) ||
            kind === "review" ||
            (kind === "plan" && k === "goals");
          return (
            <label key={k}>
              {Array.isArray(v) ? title(k) : v}
              {required ? " *" : ""}
              {Array.isArray(v) ? (
                <select name={k} defaultValue={initial[k]}>
                  {v.map((o) => (
                    <option key={o} value={o}>
                      {templates[o]?.name || o}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  name={k}
                  defaultValue={initial[k] ?? ""}
                  required={required}
                  type={type}
                  step="any"
                />
              )}
            </label>
          );
        })}
      </div>
      {kind === "plan" && (
        <p>
          Included angle increases for knee and shoulder, decreases for elbow.
          Use thresholds at least 5° apart.
        </p>
      )}
      <button>
        {kind === "login" ? "Sign in" : "Save " + kind} <ArrowRight size={17} />
      </button>
      {cancel && (
        <button type="button" className="light" onClick={cancel}>
          Cancel
        </button>
      )}
    </form>
  );
}
function Brand() {
  return (
    <div className="brand">
      <Activity size={32} />
      PhysioMotion <b>AI</b>
    </div>
  );
}
function Login({ submit, error }) {
  return (
    <div className="login">
      <article>
        <Brand />
        <div className="hero">
          <small>Rehabilitation workspace</small>
          <h1>
            Intelligent movement.
            <br />
            <em>Measurable progress.</em>
          </h1>
          <svg viewBox="0 0 530 220" aria-hidden="true">
            {Array.from({ length: 22 }, (_, i) => (
              <path
                key={i}
                d={`M0 ${155 + i * 2} C140 ${212 - i * 6},140 ${-110 + i * 13},280 ${95 + i * 4} S390 ${275 - i * 10},530 ${20 + i * 6}`}
                stroke="#57dfcc"
                strokeOpacity={1 - i * 0.038}
                fill="none"
              />
            ))}
          </svg>
        </div>
        <span>
          <ShieldCheck size={18} /> Local processing · Video stays on this
          device
        </span>
      </article>
      <main>
        <div>
          <small>Clinic access</small>
          <h1>Welcome back</h1>
          <p>Sign in to your clinical workspace.</p>
          {error && <p role="alert">{error}</p>}
          <Form kind="login" submit={submit} />
          <footer>Engineering preview · Synthetic records only</footer>
        </div>
      </main>
    </div>
  );
}
async function request(action, data) {
  const res = await fetch(
    "/api/" + action,
    data
      ? {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": document.cookie
              .split("; ")
              .find((v) => v.startsWith("csrftoken="))
              ?.split("=")[1],
          },
          body: JSON.stringify(data),
        }
      : {},
  );
  const json = await res
    .json()
    .catch(() => ({ error: "Request denied. Refresh and sign in again." }));
  if (!res.ok) throw Error(json.error);
  return json;
}
function Metrics({ rows }) {
  return (
    <div className="metrics">
      {rows.map(([label, value]) => (
        <section key={label}>
          <span>{label}</span>
          <h1>{value}</h1>
        </section>
      ))}
    </div>
  );
}
function Details({ data }) {
  return (
    <dl>
      {Object.entries(data)
        .filter(([k, v]) => v !== null && v !== "" && k !== "events")
        .map(([k, v]) => (
          <div key={k}>
            <dt>{title(k)}</dt>
            <dd>{String(v)}</dd>
          </div>
        ))}
    </dl>
  );
}
const menu = {
  Dashboard: LayoutDashboard,
  Patients: Users,
  "Exercise library": BookOpen,
  "Live assessment": ScanLine,
  "Session history": History,
};
function App() {
  const [db, update] = useState(null),
    [error, warn] = useState(""),
    [page, show] = useState("Dashboard"),
    [pid, choose] = useState(),
    [form, edit] = useState(),
    [tab, switchTab] = useState("Overview"),
    [query, search] = useState(""),
    [archive, toggle] = useState(false),
    [live, open] = useState(),
    [from, since] = useState(""),
    [until, to] = useState("");
  function go(next, id, section = "Overview") {
    choose(id);
    show(next);
    switchTab(section);
    edit(null);
    warn("");
    open(null);
    since("");
    to("");
    search("");
  }
  async function run(action, data) {
    warn("");
    try {
      const result = data ? await request(action, data) : {};
      const fresh = await request("state");
      update(fresh);
      if (result.patient)
        go(
          "Patients",
          result.patient,
          {
            assessment: "Assessments",
            plan: "Plans",
            session: "History",
            review: "History",
          }[action],
        );
      else go("Dashboard");
    } catch (e) {
      warn(e.message);
    }
  }
  useEffect(() => {
    run();
  }, []);
  if (!db?.user) return <Login submit={(d) => run("login", d)} error={error} />;
  if (db.admin)
    return (
      <main>
        <Brand />
        <h1>Administration</h1>
        <a href="/admin/">Manage clinic and accounts</a>
        <button onClick={() => run("logout", {})}>Sign out</button>
      </main>
    );
  const { patients, entries } = db;
  const p = patients.find((x) => x.id === pid),
    person = (e) => patients.find((x) => x.id === e.patient_id);
  const all = entries.filter((e) => !p || e.patient_id === pid);
  const by = (k) => all.filter((e) => e.kind === k);
  const plans = by("plan"),
    current = plans.filter((e) => !plans.some((r) => r.parent_id === e.id));
  const active = current.filter(
    (e) => e.data.status === "Active" && !person(e).archived,
  );
  const sessions = by("session"),
    reviews = (e) => by("review").filter((r) => r.parent_id === e.id);
  const pending = sessions.filter((e) => !reviews(e).length);
  const register = () => {
    go("Patients");
    edit({ kind: "patient" });
  };
  const profile = (id, t) => go("Patients", id, t);
  function planCard(e) {
    const d = e.data,
      patient = person(e);
    const ready =
      patient.consent === "Granted" &&
      d.start <= new Date().toLocaleDateString("sv-SE");
    return (
      <section key={e.id}>
        <small>
          {patient.name} · {d.status} · v{d.version}
        </small>
        <h2>{d.name}</h2>
        <h3>
          {templates[d.exercise].name} · {d.side}
        </h3>
        <p>
          {d.sets} × {d.reps} reps · {d.origin}° → {d.target}° · Review{" "}
          {d.review}
        </p>
        <p>{d.goals}</p>
        {!patient.archived && (
          <>
            {d.status === "Active" &&
              (ready ? (
                <button
                  onClick={() => {
                    choose(patient.id);
                    open(e);
                  }}
                >
                  <ScanLine />
                  Start session
                </button>
              ) : (
                <p>Requires consent and a reached start date.</p>
              ))}
            <button
              className="light"
              onClick={() => {
                profile(patient.id, "Plans");
                edit({ kind: "plan", entry: e });
              }}
            >
              Revise plan
            </button>
          </>
        )}
      </section>
    );
  }
  function history(e) {
    const d = e.data,
      plan = plans.find((r) => r.id === e.parent_id).data;
    return (
      <section key={e.id}>
        <small>
          {date(e)} · {reviews(e)[0]?.data.outcome || "Awaiting review"}
        </small>
        <h3>
          {person(e).name} · {templates[plan.exercise].name} · {plan.side}
        </h3>
        <p>
          {plan.name} v{plan.version} · {d.events.length}/
          {plan.reps * plan.sets} reps · {d.partial} incomplete ·{" "}
          {d.seconds.toFixed(1)} s ·{" "}
          {Math.round(100 * (1 - d.lost / d.seconds))}% tracked
        </p>
        <p>{d.comment}</p>
        <details>
          <summary>Camera estimates and assigned targets</summary>
          <Details data={plan} />
          {d.events.map((r, i) => (
            <p key={i}>
              Rep {i + 1} · {r.min.toFixed(1)}° – {r.max.toFixed(1)}° ·{" "}
              {r.mean.toFixed(1)} °/s mean · {r.peak.toFixed(1)} °/s peak ·{" "}
              {(r.out + r.hold + r.back).toFixed(2)} s
            </p>
          ))}
        </details>
        {reviews(e).map((r) => (
          <p key={r.id}>
            {r.author__username} · {r.data.outcome} · {r.data.notes}
          </p>
        ))}
        {!person(e).archived && (
          <button
            className="light"
            onClick={() => {
              profile(e.patient_id, "History");
              edit({ kind: "review", entry: e });
            }}
          >
            Record review
          </button>
        )}
      </section>
    );
  }
  function records(rows, render) {
    return rows.length ? rows.map(render) : <section>No records yet.</section>;
  }
  function save(d) {
    if (
      form.kind === "patient" &&
      !p &&
      patients.some(
        (x) =>
          x.name.toLowerCase() === d.name.trim().toLowerCase() &&
          x.dob === d.dob,
      ) &&
      !window.confirm("Matching patient exists. Register another?")
    )
      return;
    run(form.kind, { ...d, patient: pid, parent: form.entry?.id });
  }
  const trend = sessions.filter(
    (e) =>
      (!from || e.created.slice(0, 10) >= from) &&
      (!until || e.created.slice(0, 10) <= until),
  );
  return (
    <div className="app">
      {!live && (
        <aside>
          <Brand />
          <small>{db.clinic}</small>
          <nav>
            {Object.entries(menu).map(([k, Icon]) => (
              <button
                className={k === page ? "selected" : ""}
                key={k}
                onClick={() => go(k)}
              >
                <Icon />
                {k}
              </button>
            ))}
          </nav>
          <footer>
            {db.user}
            <button onClick={() => run("logout", {})}>
              <LogOut />
              Sign out
            </button>
          </footer>
        </aside>
      )}
      <main>
        <small>
          PhysioMotion AI / Engineering preview · Synthetic records only
        </small>
        <header>
          <h1>{live ? "Live assessment" : p ? p.name : page}</h1>
          {!live && !form && !p && ["Dashboard", "Patients"].includes(page) && (
            <button onClick={register}>
              <Plus />
              Register patient
            </button>
          )}
        </header>
        {error && <p role="alert">{error}</p>}
        {live ? (
          <Camera
            entry={live}
            close={() => profile(pid, "Plans")}
            save={(d) => run("session", { ...d, patient: pid })}
          />
        ) : form ? (
          <section>
            <h2>
              {form.entry && form.kind === "plan" ? "Revise" : title(form.kind)}{" "}
              {form.kind === "plan" ? "· One exercise per plan" : ""}
            </h2>
            <Form
              kind={form.kind}
              initial={
                form.kind === "patient"
                  ? p
                  : form.kind === "plan"
                    ? form.entry?.data
                    : { area: p?.area }
              }
              submit={save}
              cancel={() => edit(null)}
            />
          </section>
        ) : p ? (
          <>
            <p>
              #{pid} · {p.area} · Consent {p.consent} · {db.user}
            </p>
            <div className="tabs">
              {[
                "Overview",
                "Assessments",
                "Plans",
                "History",
                "Progress",
                "Reports",
              ].map((t) => (
                <button
                  key={t}
                  className={t === tab ? "" : "light"}
                  onClick={() => switchTab(t)}
                >
                  {t}
                </button>
              ))}
            </div>
            {tab === "Overview" && (
              <section>
                <Details data={p} />
                {!p.archived && (
                  <button onClick={() => edit({ kind: "patient" })}>
                    Edit patient
                  </button>
                )}
                <button
                  className="light"
                  onClick={() => run("archive", { patient: pid })}
                >
                  {p.archived ? "Restore" : "Archive"}
                </button>
              </section>
            )}
            {tab === "Assessments" && (
              <>
                {!p.archived && (
                  <button onClick={() => edit({ kind: "assessment" })}>
                    Add assessment
                  </button>
                )}
                {records(by("assessment"), (e) => (
                  <section key={e.id}>
                    <small>
                      Clinician entered · {date(e)} · ROM in degrees
                    </small>
                    <Details data={e.data} />
                  </section>
                ))}
              </>
            )}
            {tab === "Plans" && (
              <>
                {!p.archived && (
                  <button onClick={() => edit({ kind: "plan" })}>
                    Create plan
                  </button>
                )}
                {records(current, planCard)}
                <details>
                  <summary>Version history</summary>
                  {plans.map((e) => (
                    <section key={e.id}>
                      {date(e)}
                      <Details data={e.data} />
                    </section>
                  ))}
                </details>
              </>
            )}
            {tab === "History" && records(sessions, history)}
            {tab === "Reports" && (
              <section>
                <h2>Rehabilitation report</h2>
                <p>All assessments, plans, exercise estimates and reviews.</p>
                <a href={"/api/report?patient=" + pid}>
                  <FileDown />
                  Download PDF
                </a>
              </section>
            )}
            {tab === "Progress" && (
              <section>
                <h2>Session comparisons</h2>
                <div className="fields">
                  <label>
                    From
                    <input
                      type="date"
                      value={from}
                      onChange={(e) => since(e.target.value)}
                    />
                  </label>
                  <label>
                    Through
                    <input
                      type="date"
                      value={until}
                      onChange={(e) => to(e.target.value)}
                    />
                  </label>
                </div>
                {records(trend, (e) => {
                  const plan = plans.find((a) => a.id === e.parent_id).data,
                    rs = e.data.events;
                  const avg = (fn) =>
                    (rs.reduce((sum, r) => sum + fn(r), 0) / rs.length).toFixed(
                      1,
                    );
                  return (
                    <div key={e.id}>
                      <h3>
                        {date(e)} · {plan.exercise} {plan.side} · {rs.length}/
                        {plan.sets * plan.reps} reps
                      </h3>
                      <progress value={rs.length} max={plan.sets * plan.reps} />
                      <p>
                        {rs.length
                          ? avg((r) => r.max - r.min) +
                            "° mean excursion · " +
                            avg((r) => r.mean) +
                            " °/s · " +
                            avg((r) => r.out + r.hold + r.back) +
                            " s per rep"
                          : "No complete reps"}
                      </p>
                    </div>
                  );
                })}
              </section>
            )}
          </>
        ) : (
          <>
            {page === "Dashboard" && (
              <>
                <Metrics
                  rows={[
                    ["Registered patients", patients.length],
                    ["Active plans", active.length],
                    [
                      "Completed sessions",
                      sessions.filter((e) => e.data.completed).length,
                    ],
                    ["Awaiting review", pending.length],
                  ]}
                />
                <button onClick={() => go("Live assessment")}>
                  <ScanLine />
                  Start session
                </button>
                <h2>Recent activity</h2>
                <section>
                  {entries.length
                    ? entries.slice(0, 8).map((e) => (
                        <button
                          className="row"
                          key={e.id}
                          onClick={() => profile(e.patient_id)}
                        >
                          <strong>{person(e).name}</strong>
                          <span>{title(e.kind)} recorded</span>
                          {date(e)} <ArrowRight />
                        </button>
                      ))
                    : "Register a patient to begin."}
                </section>
                <h2>Upcoming plan reviews</h2>
                {records(
                  active
                    .filter(
                      (e) =>
                        e.data.review >= new Date().toLocaleDateString("sv-SE"),
                    )
                    .sort((a, b) => a.data.review.localeCompare(b.data.review))
                    .slice(0, 5),
                  planCard,
                )}
              </>
            )}
            {page === "Patients" && (
              <section>
                <input
                  placeholder="Search by name, region or ID"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                <label>
                  <input
                    type="checkbox"
                    checked={archive}
                    onChange={() => toggle(!archive)}
                  />{" "}
                  Archived patients
                </label>
                {records(
                  patients
                    .filter(
                      (x) =>
                        x.archived === archive &&
                        [x.name, x.area, x.id]
                          .join(" ")
                          .toLowerCase()
                          .includes(query.toLowerCase()),
                    )
                    .sort((a, b) => a.name.localeCompare(b.name)),
                  (x) => (
                    <button
                      key={x.id}
                      className="row"
                      onClick={() => profile(x.id)}
                    >
                      <strong>{x.name}</strong>#{x.id} · {x.area}
                      <ArrowRight />
                    </button>
                  ),
                )}
              </section>
            )}
            {page === "Live assessment" && records(active, planCard)}
            {page === "Session history" && records(sessions, history)}
            {page === "Exercise library" &&
              Object.values(templates).map((t) => (
                <section key={t.name}>
                  <small>Template v1 · Unvalidated</small>
                  <h2>{t.name}</h2>
                  <p>
                    {t.view} view · Left or right · {t.labels}
                  </p>
                  Included angle at the middle joint{" "}
                  {t.sign > 0 ? "increases" : "decreases"} toward target.
                  Minimum visibility 0.65.
                </section>
              ))}
          </>
        )}
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
