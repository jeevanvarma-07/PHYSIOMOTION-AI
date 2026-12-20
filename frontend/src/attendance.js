const dayKey = (date) => date.toLocaleDateString("sv-SE");

export function attendance(plans, sessions, now) {
  const today = dayKey(now);
  const window = new Map();
  for (let i = 0; i < 14; i++) {
    const date = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - i,
      12,
    );
    window.set(dayKey(date), { date, rows: [], best: new Map() });
  }
  for (const { plan, saved, reps } of sessions) {
    const day = window.get(dayKey(new Date(saved)));
    if (day) day.best.set(plan, Math.max(day.best.get(plan) ?? 0, reps));
  }
  const counts = { saved: 0, due: 0, missing: 0 };
  for (const { id, data, created } of plans) {
    if (!data.weekdays) continue;
    const assigned = dayKey(new Date(created));
    for (const [key, day] of window) {
      if (
        key < assigned ||
        key < data.start ||
        !data.weekdays.includes(String(day.date.getDay() || 7))
      )
        continue;
      const state = day.best.has(id)
        ? "saved"
        : key === today
          ? "due"
          : "missing";
      counts[state]++;
      day.rows.push({ id, data, state, reps: day.best.get(id) });
    }
  }
  return { counts, days: [...window.values()].filter((d) => d.rows.length) };
}
