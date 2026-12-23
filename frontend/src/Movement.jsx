import { useId, useRef, useState } from "react";
import { Pause, Play, ChevronRight } from "lucide-react";
import { templates } from "./motion";
import "./guides.css";

export function Study({ exercise }) {
  if (!exercise) return <Intro />;
  return <Film key={exercise} exercise={exercise} />;
}

function Film({ exercise }) {
  const t = templates[exercise];
  const player = useRef(null);
  const [started, start] = useState(false);
  const [failed, fail] = useState(false);
  return <div className="study film">
    <video ref={player} controls={started} playsInline muted loop preload="none"
      onError={() => fail(true)}
      aria-label={t.name + ". " + t.cue}
      poster={"/movements/" + exercise + ".webp"}
      src={"/movements/" + exercise + ".mp4"} />
    {!started && !failed && <button type="button" className="startGuide"
      aria-label={"Play " + t.name} onClick={() => {
        start(true);
        player.current.play().catch(() => fail(true));
      }}><Play size={19} fill="currentColor" /> Play guide</button>}
    {failed && <p role="alert" className="filmError">Video unavailable. {t.cue}</p>}
  </div>;
}

const catalog = Object.entries(templates);
export function areaFor(region = "") {
  return catalog.find(([,t]) => new RegExp("\\b"+t.area+"\\b","i").test(region))?.[1].area || "";
}
export function matching(filters) {
  return catalog.filter(([,t]) => Object.entries(filters).every(([key,value]) =>
    key === "search" ? t.name.toLowerCase().includes(value.trim().toLowerCase()) : !value || t[key] === value));
}
export function ExerciseFilters({filters, change}) {
  const fields = {area:"Body area", need:"Movement problem", position:"Position"};
  return <div className="movementFilters">
    <label>Find exercise<input type="search" placeholder="Exercise name" value={filters.search || ""}
      onChange={e => change({...filters,search:e.target.value})} /></label>
    {Object.entries(fields).map(([field,label]) => {
      const available = catalog.filter(([,t]) => field !== "need" || !filters.area || filters.area === t.area);
      return <label key={field}>{label}
        <select aria-label={label} value={filters[field] || ""} onChange={e => change({...filters,
          ...(field === "area" ? {need:""} : {}), [field]:e.target.value})}>
          <option value="">All</option>
          {[...new Set(available.map(([,t]) => t[field]))].sort().map(v => <option key={v}>{v}</option>)}
        </select>
      </label>;
    })}
    <button type="button" className="clearFilters" onClick={() => change({})}>Clear filters</button>
    <small role="status">{matching(filters).length} of {catalog.length} exercises</small>
  </div>;
}

export function Library() {
  const [filters, change] = useState({});
  const [choice, pick] = useState("knee");
  const shown = matching(filters);
  const selected = shown.some(([key]) => choice === key) ? choice : shown[0]?.[0];
  const t = templates[selected];
  return <div className="guideShelf">
    <ExerciseFilters filters={filters} change={change} />
    {!t ? <p>No exercises match. Clear a filter to see more.</p> :
    <div className="guideStage">
      <label className="guidePicker">Exercise
        <select value={selected} onChange={e => pick(e.target.value)}>
          {shown.map(([key,item]) => <option key={key} value={key}>{item.name}</option>)}
        </select>
      </label>
      <div className="guideIndex">
        {shown.map(([key,item]) => <button type="button" key={key}
          aria-pressed={selected === key} onClick={() => pick(key)}>
          <img alt="" src={"/movements/" + key + ".webp"} />
          <span>{item.name}<small>{item.position} · {item.view} view</small></span><ChevronRight size={16} />
        </button>)}
      </div>
      <div className="guideFocus" aria-live="polite">
        <small>{t.view} view · 5 sec · Offline video</small>
        <h2>{t.name}</h2>
        <Study exercise={selected} />
        <p>{t.cue}</p>
        <strong>{t.labels}</strong>
        <p>The angle at the {t.area.toLowerCase()} {t.sign > 0 ? "increases" : "decreases"} toward the target.</p>
        <p className="guideNote">This illustration shows the movement only. Follow the assigned range and pace. The camera measures a joint angle and cannot verify the whole exercise.</p>
      </div>
    </div>}
  </div>;
}

// Side projection for the knee and elbow, frontal projection for the shoulder.
function Intro({ exercise = "knee" }) {
  const id = useId();
  const [paused, setPaused] = useState(false);
  const front = exercise === "shoulder",
    arm = exercise === "elbow";
  return (
    <div className={"study " + (paused ? "still" : "")}>
      <svg
        viewBox="0 0 400 300"
        role="img"
        aria-label={
          "Illustration of " + exercise + " movement, not patient data"
        }
      >
        <defs>
          <pattern id={id} width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r=".85" fill="#789da3" />
          </pattern>
        </defs>
        <rect
          width="400"
          height="300"
          fill={"url(#" + id + ")"}
          opacity=".56"
        />
        <circle
          cx="200"
          cy="150"
          r="133"
          stroke="#fff"
          strokeOpacity=".14"
          fill="none"
        />
        <path d="M24 266H376" stroke="#70969c" />
        <g
          transform={
            front
              ? "translate(239 80)"
              : arm
                ? "translate(174 139) rotate(-90)"
                : "translate(235 166)"
          }
          aria-hidden="true"
        >
          {Array.from({ length: 19 }, (_, i) => (
            <path
              key={i}
              transform={"rotate(" + -5 * i + ")"}
              d={"M0 " + (arm ? 58 : front ? 120 : 97) + "v" + (i % 3 ? 4 : 9)}
              stroke={i % 3 ? "#659497" : "#b0dbd3"}
              strokeWidth={i % 3 ? 1 : 1.6}
            />
          ))}
        </g>
        <g fill="#688c93">
          {front ? (
            <g>
              <path d="M155 265l8-101h67l13 101h-32l-11-72-13 72Z" />
              <path fill="#bd7253" d="M187 48h26l2 25h-30Z" />
              <ellipse cx="200" cy="39" rx="19" ry="24" fill="#e39a73" />
              <path d="M181 44q-10-34 20-33t18 34l-4-17q-14 8-29 3Z" />
              <path
                fill="#078777"
                d="M185 63q14 12 30 0l27 10-10 51 3 48h-74l5-57-7-41Z"
              />
              <path
                d="M162 85l-15 58-4 51"
                stroke="#bd7253"
                strokeWidth="19"
                strokeLinecap="round"
                fill="none"
              />
              <path d="M159 73q-9 1-16 45l28 5 4-50Z" fill="#068879" />
              <path d="M239 196a116 116 0 0 0 116-116" className="orbit" />
              <g className="raise">
                <path
                  d="M239 80v115"
                  stroke="#e39a73"
                  strokeWidth="22"
                  strokeLinecap="round"
                />
                <path d="M223 77q23-20 30 6l1 34h-31Z" fill="#21a58f" />
                <path d="M239 80v115" className="axis" />
                <Joint x={239} y={141} />
              </g>
              <Joint x={239} y={80} />
            </g>
          ) : (
            <g transform={arm ? "translate(17 0)" : undefined}>
              <path
                d="M86 181v84m66-84v84M79 181h93"
                fill="none"
                stroke="#88a5ab"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path
                d="M125 159l73 7-16 78h24l21-76q2-20-16-23l-73-9Z"
                fill="#64878d"
              />
              <path d="M183 242h22l8 9 19 6v8h-54Z" />
              <path d="M130 46l-9 26 25 9 6-27" fill="#b86649" />
              <path
                d="M135 21q32-5 34 17l5 12-6 2q-1 17-14 14l-20-11Z"
                fill="#e59b77"
              />
              <path d="M132 56q-4-12-11-19-9-29 28-28 23 1 24 17-7 8-21 5l-2 12q-10-10-11 3l3 7Z" />
              <path
                d="M125 60q-17 0-26 45l-3 40 61 4 3-51q6-23-12-26Z"
                fill="#078777"
              />
              <path d="M109 89q3 26 27 46l-34-6Z" fill="#1b449f" />
              <path d="M96 140l57 1 79 8q19 1 20 19l-2 13-133-4q-27-1-21-37Z" />
              {!arm && (
                <path d="M235 258a92 92 0 0 0 92-92" className="orbit" />
              )}
              <g className={arm ? "" : "extend"}>
                <path
                  d="M218 166q14-25 34-3l-4 44-5 37h-20l-6-45Z"
                  fill="#2d6469"
                />
                <path d="M222 239h22l7 10 26 9q7 7-1 7h-57Z" fill="#fff" />
                <path d="M219 261h60v5h-60Z" fill="#068879" />
                {!arm && (
                  <>
                    <path className="axis" d="M235 166v76" />
                    <Joint x={235} y={242} />
                  </>
                )}
              </g>
              {arm ? (
                <>
                  <path
                    d="M139 87l18 52"
                    stroke="#c97e5d"
                    strokeWidth="21"
                    strokeLinecap="round"
                  />
                  <path d="M211 139A54 54 0 0 0 157 85" className="orbit" />
                  <g className="curl">
                    <path
                      d="M157 139h56"
                      stroke="#eda47a"
                      strokeWidth="17"
                      strokeLinecap="round"
                    />
                    <path className="axis" d="M157 139h56" />
                    <Joint x={213} y={139} />
                  </g>
                </>
              ) : (
                <path
                  d="M137 88l19 41 52 14"
                  stroke="#e59b77"
                  strokeWidth="18"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              )}
              <path d="M119 83q10-21 29-6l14 27-31 13Z" fill="#21a58f" />
              {arm ? (
                <>
                  <path className="axis" d="M139 87l18 52" />
                  <Joint x={139} y={87} />
                  <Joint x={157} y={139} />
                </>
              ) : (
                <>
                  <path className="axis" d="M128 160l107 6" />
                  <Joint x={128} y={160} />
                  <Joint x={235} y={166} />
                </>
              )}
            </g>
          )}
        </g>
      </svg>
      <button
        className="motionControl"
        aria-label={paused ? "Play illustration" : "Pause illustration"}
        onClick={() => setPaused(!paused)}
      >
        {paused ? <Play /> : <Pause />}
      </button>
    </div>
  );
}
function Joint({ x, y }) {
  return (
    <g>
      <circle cx={x} cy={y} r="9" fill="#8effcf" opacity=".35" />
      <circle
        cx={x}
        cy={y}
        r="5"
        fill="#102D37"
        stroke="#9fffdc"
        strokeWidth="3"
      />
    </g>
  );
}

const phases = [
  ["out", "Movement"],
  ["hold", "Hold"],
  ["back", "Return"],
];
export function Timing({ events, timeline = false, seconds }) {
  const [index, select] = useState(0);
  if (!events.length) return null;
  const total = (r) => r.out + r.hold + r.back;
  const longest = Math.max(...events.map(total));
  const selected = events[index] || events[0];
  return (
    <div className="timing">
      <div className="legend">
        {phases.map(([key, label]) => (
          <span key={key}>
            <i className={key} />
            {label}
          </span>
        ))}
      </div>
      {timeline && seconds > 0 && (
        <div className="elapsed">
          <svg
            viewBox="0 0 1000 36"
            preserveAspectRatio="none"
            role="img"
            aria-label="Completed repetitions along the session clock. Gaps indicate time outside completed repetitions."
          >
            {Array.from({ length: 101 }, (_, i) => (
              <path
                key={i}
                d={"M" + i * 10 + " 0v" + (i % 10 ? 5 : 10)}
                stroke="#799398"
              />
            ))}
            {events.map((r, i) => (
              <g key={i} opacity={i === index ? 1 : 0.55}>
                {phases.map(([k], j) => (
                  <rect
                    key={k}
                    className={k}
                    x={
                      (1000 *
                        (r.at -
                          phases
                            .slice(j)
                            .reduce((a, [key]) => a + r[key], 0))) /
                      seconds
                    }
                    y="14"
                    height="20"
                    width={(1000 * r[k]) / seconds}
                  />
                ))}
              </g>
            ))}
          </svg>
          <div>
            <span>0 s</span>
            <span>Active time</span>
            <span>{seconds.toFixed(1)} s</span>
          </div>
        </div>
      )}
      <h3>Time per repetition</h3>
      <div className="bars">
        {events.map((r, i) => (
          <button key={i} aria-pressed={i === index} onClick={() => select(i)}>
            <span>Rep {i + 1}</span>
            <svg
              viewBox="0 0 100 10"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {phases.map(([k], j) => (
                <rect
                  key={k}
                  className={k}
                  x={
                    (100 * phases.slice(0, j).reduce((n, [v]) => n + r[v], 0)) /
                    longest
                  }
                  width={(100 * r[k]) / longest}
                  height="10"
                />
              ))}
            </svg>
            <span>{total(r).toFixed(2)} s</span>
          </button>
        ))}
      </div>
      <p aria-live="polite">
        <strong>Rep {index + 1}</strong> ·{" "}
        {phases
          .map(([k, label]) => label + " " + selected[k].toFixed(2) + " s")
          .join(" · ")}
        <br />
        Estimated angle {selected.min.toFixed(1)}° – {selected.max.toFixed(1)}°
        · Peak speed {selected.peak.toFixed(1)} °/s
        {Object.hasOwn(selected, "trunk") && (
          <>
            {" "}
            · Torso change{" "}
            {selected.trunk == null
              ? "unavailable"
              : selected.trunk.toFixed(1) + "°"}
          </>
        )}
      </p>
    </div>
  );
}
