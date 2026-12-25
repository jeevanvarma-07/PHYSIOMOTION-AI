import { GettingStarted } from "./GettingStarted";
import { Ratings, Recovery } from "./Recovery";
import { Reminder } from "./Weekly.jsx";
import Attendance from "./Attendance.jsx";
import { Schedule } from "./Schedule";
import { useEffect, useState } from "react";
import { ArrowRight, LogOut, ScanLine } from "lucide-react";
import { Study } from "./Movement";
import Camera from "./Camera";
import { templates } from "./motion";
import { attendance } from "./attendance.js";
import { voiceOutput } from "./coach.js";
import "./portal.css";

export function Activation({ activate, cancel }) {
  const [issue, setIssue] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const { username, code, password, confirmation } = Object.fromEntries(
          new FormData(e.target),
        );
        if (password !== confirmation) {
          setIssue("The two passwords differ.");
          return;
        }
        setIssue("");
        activate({ username: username.trim(), code: code.trim(), password });
      }}
    >
      <label>
        Patient username
        <input name="username" autoComplete="username" required />
      </label>
      <label>
        Invitation code
        <input
          name="code"
          autoComplete="one-time-code"
          spellCheck={false}
          required
        />
      </label>
      <label>
        New password · 12–128 characters
        <input
          name="password"
          type="password"
          minLength={12}
          maxLength={128}
          required
          autoComplete="new-password"
        />
      </label>
      <label>
        Repeat password
        <input
          name="confirmation"
          type="password"
          required
          autoComplete="new-password"
        />
      </label>
      {issue && <p role="alert">{issue}</p>}
      <button>
        Activate account <ArrowRight />
      </button>
      <button type="button" className="portalLink" onClick={cancel}>
        Back to sign in
      </button>
    </form>
  );
}

export function Access({ patient, request, refresh }) {
  const [notice, show] = useState(null);
  const [feedback, describe] = useState("");
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(
      () => {
        show(null);
        status("Expired");
        describe("Invitation expired. Issue a replacement to continue.");
      },
      Math.max(0, notice.deadline - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [notice]);
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(notice.code);
      describe("Code copied. Clear the clipboard after activation.");
    } catch {
      describe("Select the invitation code and copy it manually.");
    }
  }
  const [issue, warn] = useState("");
  const [busy, wait] = useState(false);
  const [state, status] = useState(patient.portalStatus);
  useEffect(() => {
    status(patient.portalStatus);
    if (patient.portalStatus !== "Invited") show(null);
  }, [patient.portalStatus]);
  const allowed = !patient.archived && patient.consent === "Granted";
  async function change(action) {
    if (
      action === "revoke" &&
      !window.confirm(
        "Disable this patient's sign-in and invalidate their password and invitations?",
      )
    )
      return;
    warn("");
    describe("");
    wait(true);
    try {
      const result = await request(action, { patient: patient.id });
      show(
        result.code
          ? { ...result, deadline: Date.now() + result.minutes * 60000 }
          : null,
      );
      status(result.code ? "Invited" : "Off");
      await refresh();
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="portalAccess">
      <h3>Patient sign-in · {state}</h3>
      <p>
        Patients can see current assignments and session totals. Clinical notes
        stay private.
      </p>
      {!allowed ? (
        <p>Active registration and consent are required.</p>
      ) : (
        <>
          {notice && (
            <div className="handover">
              <p>
                Give these details to the patient privately. The code works once
                until {new Date(notice.deadline).toLocaleTimeString()}. Sign out
                before activation on a shared device.
                {location.protocol === "https:" && <> Open this clinic on the patient’s device at <strong>{location.origin}</strong>.</>}
              </p>
              <label>
                Patient username
                <input
                  readOnly
                  value={notice.username}
                  onFocus={(e) => e.target.select()}
                />
              </label>
              <label>
                Invitation code
                <input
                  readOnly
                  value={notice.code}
                  onFocus={(e) => e.target.select()}
                />
              </label>
              <button className="quiet" onClick={copyCode}>
                Copy code
              </button>
              <button
                className="quiet"
                onClick={() => {
                  show(null);
                  describe("");
                }}
              >
                Hide details
              </button>
            </div>
          )}
          {!notice && state !== "Active" && state !== "Blocked" && (
            <button disabled={busy} onClick={() => change("invite")}>
              {state === "Off" ? "Invite patient" : "Replace invitation"}
            </button>
          )}
          {state !== "Off" && (
            <button
              disabled={busy}
              className="quiet revoke"
              onClick={() => change("revoke")}
            >
              Revoke access
            </button>
          )}
          {state === "Active" && (
            <p>
              To reset a forgotten password, revoke access and issue a new
              invitation.
            </p>
          )}
        </>
      )}
      {feedback && <p role="status">{feedback}</p>}
      {issue && <p role="alert">{issue}</p>}
    </div>
  );
}

export function PatientPortal({ syncLabel, setExercise, request, reconnect, db, run, error, brand, refresh }) {
  const [selected, pick] = useState(null);
  const [live, selectLive] = useState(null);
  const [changed, noticeChange] = useState(false);
  const planKey = db.assignments.map(a => a.id).join(",");
  const [seenPlan, acknowledge] = useState(planKey);
  const updated = db.connected && seenPlan !== planKey;
  function open(value) {
    selectLive(value);
    setExercise(value?.id || null);
  }
  const replaced = live && !db.assignments.some(a => a.id === live.id);
  useEffect(() => {
    if (replaced) {
      open(null);
      noticeChange(true);
    }
  }, [replaced]);

  const [saved, confirm] = useState(false);
  const [fresh, mark] = useState(false);
  const [transition, setTransition] = useState("");
  const today = attendance(db.assignments, db.attendance || [], new Date()).days
    .find(day => day.date.toDateString() === new Date().toDateString());
  const due = new Set(today?.rows.filter(r => r.state === "due").map(r => r.id) || []);
  const next = db.assignments.find(a => due.has(a.id) && a.id !== live?.id);
  const entry =
    db.assignments.find((e) => e.id === selected) ||
    db.assignments.find((e) => due.has(e.id)) || db.assignments[0];
  const d = entry?.data;
  useEffect(() => {
    function protect(e) {
      if (live) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [live]);
  async function save(measurement, speakNext) {

    const result = await run("session", {
      ...measurement,
      patient: db.patient,
    });
    if (result) {
      const following = next && templates[next.data.exercise].name;
      pick(next?.id || null);
      setTransition(following ? "Next assigned exercise · " + following : "Today's scheduled routine is recorded.");
      open(null);
      confirm(true);
      window.scrollTo(0, 0);
      if (speakNext) setTimeout(() => voiceOutput(window, () => {}).say(following
        ? "Next exercise. " + following + ". Check the instructions and camera position."
        : "Routine complete. Your results are saved."), 100);
    }
  }
  return (
    <div className="portal">
      <div className="portalNav">
        {brand}
        {!live && (
          <button className="quiet" onClick={() => run("logout", {})}>
            <LogOut />
            Switch account / sign out
          </button>
        )}
      </div>
      <main>
        <div className="context">
          <span>{db.clinic}</span>
          <span aria-live="polite">{syncLabel}</span>
        </div>
        {error && <p role="alert">{error}</p>}
        {changed && <p role="alert">Your therapist changed the plan. The previous exercise was closed. Check the new instructions before starting again.</p>}
        {live && !replaced ? (
          <>
            <h1>Exercise session</h1>
            <Camera
              entry={live}
              save={save}
              nextExercise={next && templates[next.data.exercise].name}
              close={() => open(null)}
              patientMode connected={db.connected}
              request={request} patient={db.patient} reconnect={reconnect} account={db.user}
            />
          </>
        ) : (
          <>
            <header>
              <div>
                <h1>My exercises</h1>
                <p>{db.name}</p>
              </div>
              <button
                className="quiet"
                onClick={async () => {
                  mark(false);
                  confirm(false);
                  if (await refresh()) mark(true);
                }}
              >
                Refresh plans
              </button>
            </header>
            {updated && !changed && (
              <p role="status">Your therapist updated your exercises. Check the new instructions and targets.</p>
            )}
            {fresh && !saved && !updated && <p role="status">Plans refreshed.</p>}
            {saved && !updated && (
              <p role="status">
                {db.connected ? "Report delivered to your therapist." : "Session saved. Your therapist can now review it."}
              </p>
            )}
            {saved && transition && <p className="routineTransition">{transition}</p>}
            <section className="dailyRoutine" aria-labelledby="dailyRoutineTitle">
              <h2 id="dailyRoutineTitle">Today's routine</h2>
              <p>{today?.rows.length || 0} scheduled · {today?.rows.filter(r => r.state === "saved").length || 0} recorded</p>
              {today?.rows.map(row => <button key={row.id} type="button" onClick={() => pick(row.id)}>
                <span>{templates[row.data.exercise].name} · {row.data.side}</span>
                <strong>{row.state === "saved" ? "Recorded" : "Due today"}</strong>
              </button>)}
              {!today?.rows.length && <p>No exercises scheduled for today. Check your assigned plan below.</p>}
            </section>
            {db.followUps?.length>0 &&
              <a className="followLink" href="#followMessages">View therapist follow-up ↓</a>}
            <GettingStarted patient />
            <Reminder plans={db.assignments} sessions={db.attendance} choose={id=>{
              pick(id);
              requestAnimationFrame(()=>document.getElementById("selectedExercise")?.focus());
            }} />
            {!entry ? (
              <section>
                <h2>No active exercises</h2>
                <p>
                  Ask your therapist to confirm your plan and its start date.
                </p>
              </section>
            ) : (
              <>
                {db.assignments.length > 1 && (
                  <label>
                    Assigned exercise
                    <select
                      value={entry.id}
                      onChange={(e) => pick(+e.target.value)}
                    >
                      {db.assignments.map((e) => (
                        <option key={e.id} value={e.id}>
                          {templates[e.data.exercise].name} · {e.data.side}
                          {db.assignments.some(
                            (other) => other.data.name !== e.data.name,
                          ) && " · " + e.data.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <div className="station">
                  <div className="movementView">
                    <div className="viewHead">
                      <span>
                        <ScanLine />
                        Movement guide
                      </span>
                      <span>{templates[d.exercise].view} view</span>
                    </div>
                    <Study key={entry.id} exercise={d.exercise} />
                    <div className="viewFoot">
                      {templates[d.exercise].labels}
                      <span>Offline video</span>
                    </div>
                  </div>
                  <div className="controls">
                    <small>
                      {d.name} · v{d.version}
                      {d.total > 1 &&
                        " · Exercise " + d.position + " of " + d.total}
                    </small>
                    <h2 id="selectedExercise" tabIndex={-1}>
                      {templates[d.exercise].name}
                    </h2>
                    <p>{templates[d.exercise].cue}</p>
                    <Schedule plan={d} />
                    <dl>
                      <div>
                        <dt>Body side</dt>
                        <dd>{d.side}</dd>
                      </div>
                      <div>
                        <dt>Sets × reps</dt>
                        <dd>
                          {d.sets} × {d.reps}
                        </dd>
                      </div>
                      <div>
                        <dt>Start → target</dt>
                        <dd>
                          {d.origin}° → {d.target}°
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
                    {d.instructions && (
                      <p>
                        <strong>Therapist instructions</strong>
                        <br />
                        {d.instructions}
                      </p>
                    )}
                    {d.restrictions && (
                      <p>
                        <strong>Restrictions</strong>
                        <br />
                        {d.restrictions}
                      </p>
                    )}
                    <p>
                      Follow your therapist’s instructions and exercise under supervision.
                      {db.connected && " Recovery measurements are stored at the clinic. Save results to deliver the report. Video stays on your device."}
                    </p>
                    <button
                      className="begin"
                      onClick={() => {
                        confirm(false);
                        mark(false);
                        acknowledge(planKey);
                        noticeChange(false);
                        open(entry);
                        window.scrollTo(0, 0);
                      }}
                    >
                      <ScanLine />
                      Set up camera
                    </button>
                  </div>
                </div>
              </>
            )}
            <Attendance
              plans={db.assignments}
              sessions={db.attendance}
              onChoose={(id) => {
                pick(id);
                requestAnimationFrame(() => {
                  const heading = document.getElementById("selectedExercise");
                  heading?.focus({ preventScroll: true });
                  heading?.scrollIntoView({ block: "start" });
                });
              }}
            />
            <Recovery rows={db.history} />
            {db.followUps?.length>0 && <div id="followMessages">
              <h2>Therapist follow-up</h2>
              {db.followUps.map(note=><div className="sharedNote" key={note.id}>
                <strong>{templates[note.exercise].name} · {note.side}</strong><br/>
                <time>Session · {new Date(note.started).toLocaleDateString()}</time>
                <p>{note.text}</p>
                <small>Sent {new Date(note.sent).toLocaleString()}</small>
              </div>)}
            </div>}
            <h2>Recent sessions</h2>
            {db.history.length ? (
              <ol className="patientLog">
                {db.history.map((row) => (
                  <li key={row.id}>
                    <div>
                      <strong>
                        {templates[row.exercise].name} · {row.side}
                      </strong>
                      <br />
                      <time>{new Date(row.started).toLocaleString()}</time>
                      <Ratings data={row} />
                    </div>
                    <span>
                      {row.count} / {row.goal} reps
                      <br />
                      {row.seconds.toFixed(1)} s
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p>Your saved exercise sessions will appear here.</p>
            )}
          </>
        )}
      </main>
    </div>
  );
}
