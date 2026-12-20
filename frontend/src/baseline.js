export const metrics = [
  ["range", "Excursion", "°", (r) => r.max - r.min],
  ["duration", "Time per rep", " s", (r) => r.out + r.hold + r.back],
  ["speed", "Mean speed", " °/s", (r) => r.mean],
  ["trunk", "Torso change", "°", (r) => r.trunk],
];
export function median(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const i = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[i] : (sorted[i - 1] + sorted[i]) / 2;
}
export function profile(events) {
  return Object.fromEntries(
    metrics.map(([key, , , fn]) => [key, median(events.map(fn))]),
  );
}
function sameSetup(a, b) {
  return (
    a.patient_id === b.patient_id &&
    a.parent_id === b.parent_id &&
    a.data.algorithm === b.data.algorithm &&
    a.data.model === b.data.model
  );
}
// A revision changes the reference conditions. Each earlier approved session
// has equal weight regardless of the number of completed repetitions.
export function compare(candidate, sessions, reviews) {
  const prior = sessions.filter(
    (s) =>
      sameSetup(s, candidate) &&
      s.data.events.length &&
      Date.parse(s.data.ended) < Date.parse(candidate.data.started) &&
      reviews(s)[0]?.data.outcome === "Approved",
  );
  const current = profile(candidate.data.events);
  const history = prior.map((s) => profile(s.data.events));
  return {
    prior,
    rows: metrics.map(([key, label, unit]) => {
      const values = history.map((p) => p[key]).filter(Number.isFinite);
      const reference = median(values);
      return {
        key,
        label,
        unit,
        current: current[key],
        reference,
        count: values.length,
        delta:
          reference == null || current[key] == null
            ? null
            : current[key] - reference,
      };
    }),
  };
}

export function sessionSeries(candidate, sessions, reviews, key) {
  const metric = metrics.find(([id]) => id === key);
  const rows = sessions
    .filter((s) => sameSetup(s, candidate))
    .sort(
      (a, b) =>
        Date.parse(b.data.started) - Date.parse(a.data.started) || b.id - a.id,
    )
    .map((s) => ({
      id: s.id,
      started: s.data.started,
      reps: s.data.events.length,
      outcome: reviews(s)[0]?.data.outcome || "Awaiting review",
      value: median(s.data.events.map(metric[3])),
    }));
  const peak = rows.reduce((max, r) => Math.max(max, r.value ?? 0), 0);
  const step = peak > 50 ? 10 : peak > 5 ? 1 : 0.1;
  const limit = Math.max(1, Math.ceil(peak / step) * step);
  return { rows, limit, label: metric[1], unit: metric[2] };
}
