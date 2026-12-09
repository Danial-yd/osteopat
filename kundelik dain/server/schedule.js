const local = (t) => new Date(t + 5 * 3600000).toISOString();
export const day = (t) => local(t).slice(0, 10);
export function tick(l, t) {
  const date = day(t);
  const latest = Math.max(
    ...l.times.map((s) => {
      const a = Date.parse(date + "T" + s + ":00+05:00");
      return a > t ? a - 86400000 : a;
    }),
  );
  if (latest > l.cursor) {
    if (!l.due) l.due = latest;
    l.cursor = t;
    return true;
  }
  return false;
}
