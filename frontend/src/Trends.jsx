import { metrics, sessionSeries } from "./baseline";

export default function Trends({
  candidate,
  sessions,
  reviews,
  select,
  measure,
  change,
  movement,
}) {
  const { rows, limit, label, unit } = sessionSeries(
    candidate,
    sessions,
    reviews,
    measure,
  );
  return (
    <div className="sessionTrend">
      <h4>{movement}</h4>
      <label>
        Trend measure
        <select value={measure} onChange={(e) => change(e.target.value)}>
          {metrics.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <p>
        Median per session · Newest first · Same plan version and tracking setup
      </p>
      <div className="trendScale">
        <span>0{unit}</span>
        <span>
          {+limit.toFixed(1)}
          {unit}
        </span>
      </div>
      <div
        className="trendList"
        role="group"
        aria-label={label + " by session"}
      >
        {rows.map((r) => {
          const selected = candidate.id === r.id;
          const date = new Date(r.started);
          return (
            <button
              key={r.id}
              type="button"
              className="trendRow"
              aria-pressed={selected}
              disabled={!r.reps}
              onClick={() => select(r.id)}
            >
              <span>
                <time dateTime={r.started}>
                  {date.toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </time>{" "}
                · #{r.id}
              </span>
              <strong>
                {r.value == null ? "Unavailable" : r.value.toFixed(1) + unit}
              </strong>
              {r.value != null && (
                <svg aria-hidden="true" width="100%" height="8">
                  <rect width="100%" height="8" fill="#dce8eb" />
                  <rect
                    width={(100 * r.value) / limit + "%"}
                    height="8"
                    fill={selected ? "#007568" : "#557780"}
                  />
                </svg>
              )}
              <span className="trendMeta">
                {selected ? "Selected · " : ""}
                {r.outcome} · {r.reps} {r.reps === 1 ? "rep" : "reps"}
              </span>
            </button>
          );
        })}
      </div>
      <p className="explain">Select a session to compare it below.</p>
    </div>
  );
}
