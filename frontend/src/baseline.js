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
// A revision changes the reference conditions. Each earlier approved session
// has equal weight regardless of the number of completed repetitions.
export function compare(candidate, sessions, reviews) {
  const prior = sessions.filter(
    (s) =>
      s.patient_id === candidate.patient_id &&
      s.parent_id === candidate.parent_id &&
      s.data.algorithm === candidate.data.algorithm &&
      s.data.model === candidate.data.model &&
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
