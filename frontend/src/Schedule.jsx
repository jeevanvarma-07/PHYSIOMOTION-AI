import { useEffect, useState } from "react";
import "./schedule.css";
import { nextVisit, days } from "./scheduleDate";

export function Weekdays({ value = "" }) {
  return (
    <fieldset className="weekPicker" aria-describedby="dayHelp">
      <legend>Weekly schedule</legend>
      <p id="dayHelp">
        Choose exercise days. Leave all days clear for a flexible plan.
      </p>
      <div>
        {days.map((day, i) => (
          <label key={day}>
            <input
              type="checkbox"
              name="weekday"
              value={i + 1}
              aria-label={day}
              defaultChecked={value?.includes(String(i + 1))}
            />
            <span>{day.slice(0, 3)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Schedule({ plan }) {
  if (!plan.weekdays) return null;
  return <ScheduleDates plan={plan} />;
}

export function useLocalDay() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    const update = () => setNow(new Date());
    const timer = setTimeout(update, Math.max(0, midnight - Date.now()));
    window.addEventListener("focus", update);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", update);
    };
  }, [now]);
  return now;
}

function ScheduleDates({ plan }) {
  const now = useLocalDay();
  const next =
    plan.status && plan.status !== "Active" ? null : nextVisit(plan, now);
  return (
    <div className="weekSummary">
      <span>
        {days
          .filter((_, i) => plan.weekdays.includes(String(i + 1)))
          .map((d) => d.slice(0, 3))
          .join(" · ")}
      </span>
      {next && (
        <strong>
          {next.today
            ? "Scheduled today"
            : "Next session · " +
              next.date.toLocaleDateString("en-GB", {
                weekday: "short",
                day: "numeric",
                month: "short",
              })}
        </strong>
      )}
    </div>
  );
}
