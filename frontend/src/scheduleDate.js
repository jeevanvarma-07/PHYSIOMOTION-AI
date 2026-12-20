export const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export function nextVisit({ weekdays, start }, now = new Date()) {
  if (!weekdays) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const first = new Date(start + "T12:00:00");
  const date = first > today ? first : new Date(today);
  for (let i = 0; i < 7; i++) {
    if (weekdays.includes(String(date.getDay() || 7)))
      return { date, today: date.getTime() === today.getTime() };
    date.setDate(date.getDate() + 1);
  }
  return null;
}
