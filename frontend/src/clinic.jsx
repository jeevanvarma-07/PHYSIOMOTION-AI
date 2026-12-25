import { retryDelivery } from "./delivery";
import Benchmark from "./Benchmark";
import { GettingStarted } from "./GettingStarted";
import { Ratings, Recovery } from "./Recovery";
import { historyRows } from "./recoveryData";
import { WeeklyReport } from "./Weekly.jsx";
import Attendance from "./Attendance.jsx";
import { Schedule, Weekdays } from "./Schedule";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Gauge,
  Menu,
  X,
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
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import { Study, Timing, Library, ExerciseFilters, matching, areaFor } from "./Movement";
import { Quality, PersonalBaseline } from "./Quality";
import { Access, Activation, PatientPortal } from "./Portal";
import Lab from "./Lab";
import "./clinic.css";
import "./lab.css";
import Camera from "./Camera";
import { secondChecks, movementLabel } from "./movementMonitor";
import { checks } from "./formCheck";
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
    trunkLimit: "Torso change limit (°)",
    formLimit: "Form change limit (°)",
    instructions: "Instructions",
    restrictions: "Restrictions",
  },
  review: {
    outcome: ["Reviewed", "Approved", "Needs follow-up"],
    notes: "Private therapist notes",
  },
};
const recorded = (e) => new Date(e.data.started || e.created);
const date = (e) => recorded(e).toLocaleDateString();
const localDay = (e) => recorded(e).toLocaleDateString("sv-SE");
const title = (s) => s[0].toUpperCase() + s.slice(1);
const sharedKeys = ["name", "goals", "start", "review", "status"];
const sharedFields = Object.fromEntries(
  sharedKeys.map((k) => [k, fields.plan[k]]),
);
const movementFields = Object.fromEntries(
  Object.entries(fields.plan).filter(([key]) => !sharedKeys.includes(key)),
);
function Fields({ kind, initial, definitions, prefix = "", region }) {
  const [movement, selectMovement] = useState(initial.exercise || "");
  const [filters, filter] = useState(() => ({area: initial.exercise ? "" : areaFor(region)}));
  const options = definitions.exercise ? matching(filters).map(([key]) => key) : [];
  const current = options.includes(movement) ? movement : "";
  const guide = templates[current];
  return (
    <div className="fields">
      {definitions.exercise && <ExerciseFilters filters={filters} change={next => {
        filter(next);
        if (!matching(next).some(([key]) => key === movement)) selectMovement("");
      }} />}
      {definitions.exercise && (
        <p className="angleHint">
          {guide ? `${guide.cue} ${guide.view} view · ${guide.labels}. Set the target at least 5° ${guide.sign > 0 ? "above" : "below"} the start angle.` : "Choose an exercise to see the camera view and angle direction."}
          {guide && <> Check {movementLabel({exercise:current}).toLowerCase()} at the target. {secondChecks[current].horizontal && secondChecks[current].label+" limit is 5% of the shorter frame dimension."}</>}
        </p>
      )}
      {Object.entries(definitions).map(([k, v]) => {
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
                    "trunkLimit",
                    "formLimit",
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
          <label key={definitions.exercise && type === "number" ? current + k : k}>
            {k === "formLimit" && guide ? checks[movement].label + (secondChecks[movement].horizontal ? "" : " and " + secondChecks[movement].label.toLowerCase()) + " limit (°)" : Array.isArray(v) ? title(k) : v}
            {required ? " *" : ""}
            {Array.isArray(v) ? (
              <select
                name={prefix + k}
                onChange={k === "exercise" ? e => selectMovement(e.target.value) : undefined}
                required={!!prefix || k === "exercise"}
                {...(k === "exercise" ? { value: current } : { defaultValue: initial[k] ?? "" })}
              >
                {(prefix || k === "exercise") && (
                  <option value="" disabled>
                    Choose {k}
                  </option>
                )}
                {(k === "exercise" ? options : v).map((o) => (
                  <option key={o} value={o}>
                    {templates[o]?.name || o}
                  </option>
                ))}
              </select>
            ) : (
              <input
                name={prefix + k}
                autoComplete={
                  kind === "login"
                    ? k === "password"
                      ? "current-password"
                      : "username"
                    : undefined
                }
                defaultValue={definitions.exercise && type === "number" && current !== initial.exercise ? "" : initial[k] ?? ""}
                required={required}
                type={type}
                step="any"
              />
            )}
          </label>
        );
      })}
    </div>
  );
}
function Form({ kind, initial = {}, submit, cancel, region, condition, siblings = [] }) {
  const [extra, setExtra] = useState(() =>
    siblings.map((e) => ({ ...e, key: String(e.id) })),
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.target);
        const data = Object.fromEntries(form);
        if (kind === "plan") {
          data.weekdays = form.getAll("weekday").join("");
          data.additional = extra.map((row) => {
            const item = row.id ? { id: row.id } : {};
            for (const field of Object.keys(movementFields)) {
              const key = row.key + "." + field;
              item[field] = data[key];
              delete data[key];
            }
            return item;
          });
        }
        delete data.weekday;
        submit(data);
      }}
    >
      {kind === "plan" ? (
        <>
          <p className="patientContext"><strong>{region}</strong>{condition && <> · {condition}</>}</p>
          <Fields kind={kind} initial={initial} definitions={sharedFields} />
          <Weekdays value={initial.weekdays} />
          <p>
            Filters use the recorded body area when available. Choose movements after assessment. All exercises follow this schedule. Choose each movement and side
            once.
          </p>
          <fieldset className="extraMovement">
            <legend>Exercise 1</legend>
            <Fields
              kind={kind}
              initial={initial}
              region={region}
              definitions={movementFields}
            />
          </fieldset>
        </>
      ) : (
        <Fields kind={kind} initial={initial} definitions={fields[kind]} />
      )}
      {extra.map((row, index) => (
        <fieldset className="extraMovement" key={row.key}>
          <legend>Exercise {index + 2}</legend>
          <Fields
            kind="plan"
            initial={row.data}
            definitions={movementFields}
            region={region}
            prefix={row.key + "."}
          />
          <button
            type="button"
            className="light"
            onClick={() => {
              if (
                !row.id ||
                window.confirm(
                  "Remove this exercise from the next revision? Saved sessions will stay in history.",
                )
              )
                setExtra(extra.filter((x) => x.key !== row.key));
            }}
          >
            Remove exercise {index + 2}
          </button>
        </fieldset>
      ))}
      {kind === "plan" && (
        <>
          {extra.length < 8 && (
            <button
              type="button"
              className="light"
              onClick={() => {
                const key = crypto.randomUUID();
                setExtra([...extra, { key, data: {} }]);
                requestAnimationFrame(() =>
                  document.getElementsByName(key + ".exercise")[0]?.focus(),
                );
              }}
            >
              <Plus size={16} /> Add exercise
            </button>
          )}
          <p>
            New sessions exclude reps when form changes exceed the limit for 0.25 s, the torso exceeds its assigned limit, or the camera cannot verify posture.
            The default form limit is 15°. The optional torso limit checks peak change separately.
          </p>
        </>
      )}
      {kind==="review" && <div className="shareNote">
        <label>Message to patient (optional)
          <textarea name="followUp" maxLength={1000} rows={3} />
        </label>
        <p>Saving shares this message with the patient under Therapist follow-up. Private notes stay in the clinical record.</p>
      </div>}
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
      <svg viewBox="0 0 38 38" aria-hidden="true">
        <path
          d="M5 31L17 9l16 17M5 31h28"
          stroke="currentColor"
          fill="none"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <circle cx="17" cy="9" r="6" fill="#35bc9d" />
        <circle cx="33" cy="26" r="4" fill="currentColor" />
      </svg>
      PhysioMotion <b>AI</b>
    </div>
  );
}
function Login({ submit, activate, error, clear, connected }) {
  const [joining, join] = useState(false);
  return (
    <div className={joining ? "login activating" : "login"}>
      <article>
        <Brand />
        <Study />
        <div>
          <h2>Seated knee extension</h2>
          <p>Movement illustration · Side view</p>
        </div>
      </article>
      <main>
        <div>
          <small>{connected ? location.host : "Motion Lab"}</small>
          <h1>{joining ? "Activate patient account" : "Sign in"}</h1>
          <p>
            {joining
              ? "Use the invitation from your therapist."
              : "Use your patient, therapist or administrator account."}
          </p>
          {error && <p role="alert">{error}</p>}
          {joining ? (
            <Activation
              activate={activate}
              cancel={() => {
                clear();
                join(false);
              }}
            />
          ) : (
            <>
              <Form kind="login" submit={submit} />
              <button
                className="portalLink"
                onClick={() => {
                  clear();
                  join(true);
                }}
              >
                Activate patient account
              </button>
            </>
          )}
          {window.PhoneReports?.connect && !joining && (
            <button className="portalLink" onClick={() => window.PhoneReports.connect()}>Connect to a clinic</button>
          )}
          {!joining && <GettingStarted />}
          <footer>
            <ShieldCheck />
            Video stays on this device
          </footer>
          <p className="notice">For supervised evaluation only. Use fictional records.</p>
        </div>
      </main>
    </div>
  );
}
async function request(action, data, etag) {
  const res = await fetch(
    "/api/" + action,
    data
      ? {
          method: "POST",
          signal: AbortSignal.timeout?.(30000),
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": document.cookie
              .split("; ")
              .find((v) => v.startsWith("csrftoken="))
              ?.split("=")[1],
          },
          body: JSON.stringify(data),
        }
      : {signal: AbortSignal.timeout?.(15000), headers: etag ? {"If-None-Match":etag} : {}},
  );
  if (res.status === 304) return null;
  const json = await res
    .json()
    .catch(() => ({ error: "Request denied. Refresh and sign in again." }));
  if (!res.ok || json.error) throw Object.assign(Error(json.error), { status: res.status });
  if (action === "state") {
    json.connected = res.headers.get("X-Physio-Clinic") === "connected";
    json.etag = res.headers.get("ETag");
  }
  return json;
}
function Details({ data }) {
  return (
    <dl>
      {Object.entries(data)
        .filter(([k, v]) => v !== null && v !== "" && k !== "events")
        .map(([k, v]) => (
          <div key={k}>
            <dt>{title(k)}</dt>
            <dd>{k === "exercise" ? templates[v]?.name || v : String(v)}</dd>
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
  Benchmark: Gauge,
};
function App() {
  const [expanded, expand] = useState(false);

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
  const version = useRef(0);
  const [delayed, delay] = useState(false);
  const [activeExercise, setExercise] = useState(null);
  const syncLabel = db?.connected ? (delayed ? "Connection lost · retrying" : "Clinic connected") : "On this device";
  useEffect(() => {
    if (!db?.connected || !db.user || db.admin || form || live) return;
    let closed = false, pending = false;
    async function poll() {
      if (closed || pending || document.hidden) return;
      pending = true;
      const current = version.current;
      try {
        const fresh = await request("state", undefined, db.etag);
        if (closed || current !== version.current) return;
        delay(false);
        if (!fresh) return;
        if (fresh.user !== db.user || fresh.role !== db.role || fresh.patient !== db.patient) {
          setExercise(null);
          go("Dashboard");
          update({user:null,connected:true});
          warn(activeExercise ? "Session ended. Sign in again and reopen the exercise to recover saved progress." : "Session ended. Sign in again.");
          return;
        }
        update(fresh);
      } catch (e) {
        if (closed || current !== version.current) return;
        if (e.status === 403) {
          setExercise(null);
          go("Dashboard");
          update({user:null,connected:true});
          warn("Access ended. Contact your clinic.");
        } else delay(true);
      } finally {
        pending = false;
      }
    }
    const timer = setInterval(poll, 10000);
    document.addEventListener("visibilitychange", poll);
    window.addEventListener("online", poll);
    return () => {
      closed = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
      window.removeEventListener("online", poll);
    };
  }, [db, form, live, activeExercise]);
  const reportDate = useRef(null);
  function go(next, id, section = "Overview", focusDate=null) {
    reportDate.current=focusDate;
    window.scrollTo(0, 0);
    expand(false);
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
    version.current++;
    warn("");
    try {
      const payload = action === "session" ? { ...data, account: db.user } : data;
      const deliver = action === "session" && db.connected && db.role === "patient" && payload.token
        ? retryDelivery : (send) => send();
      const result = data ? await deliver(() => request(action, payload)) : {};
      const fresh = await deliver(() => request("state"));
      if (action === "session" && fresh.user !== db.user)
        throw Object.assign(Error("Sign in again to confirm your save."), {status: 401});
      version.current++;
      delay(false);
      update(fresh);
      if (action === "logout") setExercise(null);
      if (fresh.role === "patient") {
        return result;
      }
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
      return result;
    } catch (e) {
      if (action === "session") throw e;
      warn(e.message);
    }
  }
  async function reconnect(password) {
    await request("state");
    await request("login", {username: db.user, password});
    const fresh = await request("state");
    if (fresh.user !== db.user || fresh.role !== db.role)
      throw Error("Unable to verify this account.");
  }
  async function refresh() {
    version.current++;
    try {
      const fresh = await request("state");
      version.current++;
      delay(false);
      update(fresh);
      warn("");
      return true;
    } catch (e) {
      warn(e.message);
    }
  }
  useEffect(() => {
    run();
  }, []);
  if (!db?.user)
    return (
      <Login
        connected={db?.connected}
        submit={(d) => run("login", d)}
        activate={(d) => run("activate", d)}
        clear={() => warn("")}
        error={error}
      />
    );
  if (db.role === "patient")
    return (
      <PatientPortal syncLabel={syncLabel} setExercise={setExercise} request={request} reconnect={reconnect}
        db={db}
        run={run}
        error={error}
        refresh={refresh}
        brand={<Brand />}
      />
    );
  if (db.admin)
    return (
      <main>
        <Brand />
        <h1>Administration</h1>
        <a href="/admin/">Manage clinic and accounts</a>
        <button onClick={() => run("logout", {})}>Switch account / sign out</button>
      </main>
    );
  const { patients, entries } = db;
  const p = patients.find((x) => x.id === pid),
    person = (e) => patients.find((x) => x.id === e.patient_id);
  const all = entries.filter((e) => !p || e.patient_id === pid);
  const by = (k) => all.filter((e) => e.kind === k);
  const plans = by("plan"),
    current = plans.filter(
      (e) => !e.data.retired && !plans.some((r) => r.parent_id === e.id),
    );
  const active = current.filter(
    (e) => e.data.status === "Active" && !person(e).archived,
  );
  const sessions = by("session"),
    reviews = (e) => by("review").filter((r) => r.parent_id === e.id);
  const home = page === "Dashboard" && !live && !form;
  const pending = sessions.filter((e) => !reviews(e).length);
  const register = () => {
    go("Patients");
    edit({ kind: "patient" });
  };
  const profile = (id, t, date) => go("Patients", id, t, date);
  function planCard(e) {
    const d = e.data,
      patient = person(e);
    const ready =
      patient.consent === "Granted" &&
      d.start <= new Date().toLocaleDateString("sv-SE");
    return (
      <section key={e.id} className="plan">
        <div>
          <small>
            {patient.name} · {d.status} · v{d.version}
          </small>
          <h2>{d.name}</h2>
          {d.total > 1 && (
            <small>
              Exercise {d.position} of {d.total}
            </small>
          )}
          <h3>
            {templates[d.exercise].name} · {d.side}
          </h3>
          <p>
            {d.sets} × {d.reps} reps · {d.origin}° → {d.target}° · Review{" "}
            {d.review}
          </p>
          <Schedule plan={d} />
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
              {(!d.position || d.position === 1) && (
                <button
                  className="light"
                  onClick={() => {
                    profile(patient.id, "Plans");
                    edit({ kind: "plan", entry: e });
                  }}
                >
                  Revise plan
                </button>
              )}
            </>
          )}
        </div>
        <Study exercise={d.exercise} />
      </section>
    );
  }
  function history(e) {
    const d = e.data,
      plan = plans.find((r) => r.id === e.parent_id).data;
    return (
      <section key={e.id}>
        <small>
          {date(e)} · {d.source || "Therapist"} ·{" "}
          {reviews(e)[0]?.data.outcome || "Awaiting review"}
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
        {d.calibration && <p>Initial camera baseline · {d.calibration.angle}° · {d.calibration.spread}° spread across {d.calibration.frames} frames</p>}
        <Ratings data={d} />
        <p>{d.comment}</p>
        <Quality tracking={d.tracking} events={d.events} plan={plan} />
        <Timing events={d.events} />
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
            {r.author__username} · {r.data.outcome} · {new Date(r.created).toLocaleString()}
            <br/>Private notes · {r.data.notes}
            {r.data.followUp && <span className="sharedNote">Shared with patient · {r.data.followUp}</span>}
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
    (e) => (!from || localDay(e) >= from) && (!until || localDay(e) <= until),
  );
  return (
    <div className="app">
      {!live && (
        <aside className={expanded ? "expanded" : ""}>
          <Brand />

          <button
            className="menuToggle"
            aria-label="Navigation"
            aria-expanded={expanded}
            onClick={() => expand(!expanded)}
          >
            {expanded ? <X /> : <Menu />}
          </button>
          <nav aria-label="Clinic">
            {Object.entries(menu).map(([k, Icon]) => (
              <button
                aria-current={k === page ? "page" : undefined}
                className={k === page ? "selected" : ""}
                key={k}
                onClick={() => go(k)}
              >
                <Icon />
                {k === "Dashboard" ? "Motion Lab" : k}
              </button>
            ))}
          </nav>
          <footer>
            {db.user}
            <button onClick={() => run("logout", {})}>
              <LogOut />
              Switch account / sign out
            </button>
          </footer>
        </aside>
      )}
      <main
        className={home ? "labMain" : live ? "cameraPage" : ""}
        key={[page, pid, tab, form?.kind, live?.id].join("-")}
      >
        {!home && (
          <>
            <div className="context">
              <span>{db.clinic}</span>
              <span aria-live="polite">{syncLabel}</span>
            </div>
            <header>
              <h1>
                {live
                  ? "Live assessment"
                  : p
                    ? p.name
                    : form?.kind === "patient"
                      ? "Register patient"
                      : page === "Dashboard"
                        ? "Motion Lab"
                        : page}
              </h1>
              {!live &&
                !form &&
                !p &&
                ["Dashboard", "Patients"].includes(page) && (
                  <button onClick={register}>
                    <Plus />
                    Register patient
                  </button>
                )}
            </header>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        {live ? (
          <Camera
            entry={live} request={request} patient={pid} reconnect={reconnect} account={db.user}
            close={() => profile(pid, "Plans")}
            save={(d) => run("session", { ...d, patient: pid })}
          />
        ) : form ? (
          <section>
            <h2>
              {form.entry && form.kind === "plan" ? "Revise" : title(form.kind)}{" "}
              {form.kind === "plan"
                ? form.entry
                  ? "plan"
                  : "· Exercise targets"
                : ""}
            </h2>
            <Form
              region={p?.area}
              condition={p?.condition}
              kind={form.kind}
              siblings={
                form.entry?.data.bundle
                  ? current
                      .filter(
                        (x) =>
                          x.data.bundle === form.entry.data.bundle &&
                          x.id !== form.entry.id,
                      )
                      .sort((a, b) => a.data.position - b.data.position)
                  : []
              }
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
            <div className="tabs" role="group" aria-label="Patient sections">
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
                  aria-pressed={t === tab}
                  className={t === tab ? "" : "light"}
                  onClick={() => switchTab(t)}
                >
                  {t}
                </button>
              ))}
            </div>
            {tab === "Overview" && (
              <section>
                <Details
                  data={Object.fromEntries(
                    Object.entries(p).filter(([k]) => k !== "portalStatus"),
                  )}
                />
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
                <Access
                  key={p.id}
                  patient={p}
                  request={request}
                  refresh={refresh}
                />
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
                <WeeklyReport focusDate={reportDate.current} key={p.id} patient={p} plans={plans} sessions={sessions} />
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
                <Attendance
                  plans={active}
                  sessions={sessions.map((e) => ({
                    plan: e.parent_id,
                    saved: e.created,
                    reps: e.data.events.length,
                  }))}
                />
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
                <Recovery rows={historyRows(trend,plans)} />
                <PersonalBaseline
                  key={from + "-" + until}
                  sessions={trend}
                  plans={plans}
                  reviews={reviews}
                />
                {records(trend, (e) => {
                  const plan = plans.find((a) => a.id === e.parent_id).data,
                    rs = e.data.events;
                  const avg = (fn) =>
                    (rs.reduce((sum, r) => sum + fn(r), 0) / rs.length).toFixed(
                      1,
                    );
                  return (
                    <div key={e.id} className="comparison">
                      <h3>
                        {date(e)} · {templates[plan.exercise].name} {plan.side} · {rs.length}/
                        {plan.sets * plan.reps} reps
                      </h3>
                      <p>
                        Plan v{plan.version} · Target {plan.origin}° →{" "}
                        {plan.target}° · {e.data.lost.toFixed(1)} s tracking
                        lost · {e.data.partial} incomplete
                      </p>
                      <Timing events={rs} />
                      <progress
                        aria-label="Repetitions completed"
                        value={rs.length}
                        max={plan.sets * plan.reps}
                      />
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
            {home && (
              <Lab
                {...{
                  patients,
                  plans,
                  active,
                  sessions,
                  pending,
                  profile,
                  register,
                  go,
                  entries,
                }}
                syncLabel={syncLabel} connected={db.connected} clinic={db.clinic}
                launch={(e) => {
                  choose(e.patient_id);
                  open(e);
                  window.scrollTo(0, 0);
                }}
              />
            )}
            {page === "Patients" && (
              <section>
                <input
                  aria-label="Search patients"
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
            {page === "Benchmark" && <Benchmark />}
            {page === "Exercise library" && <Library />}
          </>
        )}
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
