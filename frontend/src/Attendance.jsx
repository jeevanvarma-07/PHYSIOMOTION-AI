import { attendance } from "./attendance.js";
import { useLocalDay } from "./Schedule";
import { templates } from "./motion";
import "./attendance.css";

const labels = { saved: "Saved", due: "Due today", missing: "No record" };
export default function Attendance({ plans, sessions = [], onChoose }) {
  const now = useLocalDay();
  const { counts, days } = attendance(plans, sessions, now);
  return (
    <div className="attendance">
      <h2>Exercise attendance</h2>
      <p>Last 14 days · Current plan revisions only</p>
      {days.length ? (
        <>
          <div className="attendanceTotals">
            {Object.entries(labels).map(([key, label]) => (
              <span key={key}>
                <b>{counts[key]}</b> {label}
              </span>
            ))}
          </div>
          {days.map(({ date, rows }, i) => (
            <details key={date.getTime()} open={i === 0}>
              <summary>
                {date.toDateString() === now.toDateString()
                  ? "Today"
                  : date.toLocaleDateString("en-GB", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
                <span>
                  {rows.filter((r) => r.state === "saved").length} of{" "}
                  {rows.length} saved
                </span>
              </summary>
              {rows.map(({ id, data, state, reps }) => (
                <div className="attendanceRow" key={id}>
                  <div>
                    <strong>
                      {templates[data.exercise].name} · {data.side}
                    </strong>
                    <br />
                    {data.name} · v{data.version}
                  </div>
                  <div className={state}>
                    {labels[state]}
                    {state === "due" && onChoose && (
                      <button
                        type="button"
                        className="viewDue"
                        aria-label={
                          "View " +
                          templates[data.exercise].name +
                          " " +
                          data.side +
                          " " +
                          data.name
                        }
                        onClick={() => onChoose(id)}
                      >
                        View exercise
                      </button>
                    )}
                    {state === "saved" && (
                      <>
                        <br />
                        {reps} / {data.sets * data.reps} reps
                        <br />
                        {reps >= data.sets * data.reps
                          ? "Rep goal met"
                          : "Below rep goal"}
                      </>
                    )}
                  </div>
                </div>
              ))}
            </details>
          ))}
          <p>
            A save counts once per scheduled exercise, even below the rep goal.
            Reps show the best attempt that day. Earlier plan versions stay in
            session history.
          </p>
        </>
      ) : (
        <p>
          No exercises scheduled in this period. Flexible plans appear in
          session history.
        </p>
      )}
    </div>
  );
}
