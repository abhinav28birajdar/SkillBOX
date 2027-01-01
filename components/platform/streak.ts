// Local calendar days are compared without assuming that every day lasts 24 hours.
function ordinal(date: Date) {
  return (
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
  );
}
export function streakStats(
  rows: readonly { earned_at: string }[],
  now = new Date(),
) {
  const today = ordinal(now);
  const days = new Set(
    rows
      .map((r) => ordinal(new Date(r.earned_at)))
      .filter((day) => Number.isFinite(day) && day <= today),
  );
  let current = 0,
    best = 0,
    start = days.has(today) ? today : today - 1;
  while (days.has(start - current)) current++;
  for (const day of days) {
    if (days.has(day - 1)) continue;
    let end = day;
    while (days.has(end + 1)) end++;
    best = Math.max(best, end - day + 1);
  }
  return {
    current,
    best,
    total: days.size,
    done: days.has(today),
    week: Array.from({ length: 7 }, (_, i) => {
      const d = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 6 + i,
      );
      return {
        label: d.toLocaleDateString("en", { weekday: "short" }),
        active: days.has(today - 6 + i),
        today: i === 6,
      };
    }),
  };
}
